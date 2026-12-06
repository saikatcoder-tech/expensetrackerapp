import assert from "node:assert/strict";
import test from "node:test";
import { handle } from "../supabase/functions/financial-assistant/handler.ts";
import { draftFields } from "../supabase/functions/financial-assistant/logic.ts";

const env = name => ({ SUPABASE_URL:"https://project.invalid", SUPABASE_ANON_KEY:"public-test", GEMINI_API_KEY:"test-only" })[name];
const month = "2026-12-01", today = "2026-12-05", owner = "00000000-0000-4000-a000-000000000001";
const request = (mode, message) => new Request("https://local.invalid", { method:"POST", headers:{ authorization:"Bearer test-user" },
  body:JSON.stringify({ mode, message, month, today, user_id: "untrusted-owner" }) });
test("rejects missing or invalid sessions before database or AI access", async () => {
  assert.equal((await handle(new Request("https://local.invalid",{method:"POST"}),env,()=>assert.fail())).status,401);
  const response = await handle(request("chat","hi"),env,url => {
    assert.equal(url,"https://project.invalid/auth/v1/user");
    return Response.json({}, {status:401});
  });
  assert.equal(response.status,401);
});

for (const mode of ["summary","draft"]) test(`${mode}: scoped reads, minimized Gemini payload, no writes`, async () => {
  const message = "Anita paid INR 387.42 for lunch yesterday at SecretCafe";
  let modelCalls = 0;
  const response = await handle(request(mode,message),env,(url, options) => {
    if (url.endsWith("/auth/v1/user")) return Response.json({id:owner});
    if (url.endsWith("/rpc/consume_assistant_request")) {
      assert.equal(options.headers.authorization, "Bearer test-user");
      return Response.json(0);
    }
    if (url.includes("/rest/v1/")) {
      assert.equal(options.method ?? "GET","GET");
      assert.equal(options.headers.authorization,"Bearer test-user");
      const params = new URL(url).searchParams;
      assert.equal(params.get("user_id"), `eq.${owner}`);
      if (params.get("offset") !== "0") return Response.json([]);
      if (url.includes("/categories?")) return Response.json([{id:"private-id", name:"Food"}]);
      assert.equal(mode,"summary");
      assert.equal(params.get("select"),"kind,category_id,amount_paise");
      return Response.json([{kind:"expense",category_id:"private-id",amount_paise:38742}]);
    }
    assert.equal(new URL(url).hostname,"generativelanguage.googleapis.com");
    assert.equal(options.headers.authorization,undefined);
    assert.doesNotMatch(options.body,/Anita|387|SecretCafe|private-id|untrusted-owner|test-user|2026-12/);
    assert.equal(JSON.parse(options.body).store,false);
    modelCalls++;
    return Response.json({steps:[{type:"model_output",content:[{type:"text",text:JSON.stringify({topic:"food",kind:"expense",tip:"Review {{expenses}}."})}]}]});
  });
  assert.equal(response.status,200);
  assert.equal(modelCalls,1);
  const result = await response.json();
  if (mode === "summary") assert.match(result.text,/Review ₹387\.42/);
  else assert.deepEqual(result.draft,{amount:"387.42",day:"2026-12-04",categoryId:"private-id",kind:"expense",suggestedName:"",note:message});
});

test("ambiguous amounts and invalid explicit dates need manual input", () => {
  assert.deepEqual(draftFields("Lunch 200 plus 30 on 2026-02-30",today),{amount:"",day:""});
  assert.deepEqual(draftFields("Rent Rs 1,20,500 on 2026-12-01",today),{amount:"120500",day:"2026-12-01"});
});

test("distinguishes a model timeout from an invalid model reply or a failed ledger read", async () => {
  for (const [failure, status, hint] of [["timeout",504,"timeout"],["output",502,"incomplete"],["ledger",502,"ledger"]]) {
    const result = await handle(request("draft","lunch"),env,url => {
      if (url.endsWith("/auth/v1/user")) return Response.json({id:owner});
      if (url.endsWith("/rpc/consume_assistant_request")) return Response.json(0);
      if (url.includes("/rest/v1/")) return Response.json([], {status:failure === "ledger" ? 503 : 200});
      if (failure === "timeout") throw new DOMException("test", "TimeoutError");
      return Response.json({steps:[]});
    });
    assert.equal(result.status,status);
    assert.ok((await result.json()).error.includes(hint));
  }
});

test("reports provider failures without disclosing upstream messages or confusing them with app login", async () => {
  for (const [status, details, hint] of [[400, [{reason:"API_KEY_INVALID"}], "Key rejected"], [404, [], "Model or endpoint"], [503, [], "Retry later"]]) {
    const response = await handle(request("draft","lunch"),env,url => {
      if (url.endsWith("/auth/v1/user")) return Response.json({id:owner});
      if (url.endsWith("/rpc/consume_assistant_request")) return Response.json(0);
      if (url.includes("/rest/v1/")) return Response.json([]);
      return Response.json({error:{message:"private-upstream-detail",details}}, {status});
    });

    const {error} = await response.json();
    assert.equal(response.status,502);
    assert.ok(error.includes(`Gemini HTTP ${status}`) && error.includes(hint));
    assert.ok(!error.includes("private-upstream-detail"));
  }
});

test("a missing or exhausted allowance stops before financial data or Gemini", async () => {
  for (const [quota,status] of [[60,429],[null,502]]) {
    const result = await handle(request("draft","coffee"),env,url => {
      if (url.endsWith("/auth/v1/user")) return Response.json({id:owner});
      assert.ok(url.endsWith("/rpc/consume_assistant_request"));
      return Response.json(quota);
    });
    assert.equal(result.status,status);
    if (status === 429) assert.equal(result.headers.get("Retry-After"),"60");
  }
});

test("unsupported shorthand is not silently interpreted as fewer rupees or today's date", () => {
  assert.deepEqual(draftFields("Paid ₹.50 last Friday",today),{amount:"0.50",day:""});
  assert.deepEqual(draftFields("Pay 2k rent tomorrow",today),{amount:"",day:"2026-12-06"});
  assert.equal(draftFields("Received 3 lakh",today).amount,"");
});
