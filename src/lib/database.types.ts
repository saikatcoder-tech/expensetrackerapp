type Table<Row, Required extends keyof Row = never> = {
  Row: Row;
  Insert: Pick<Row, Required> & Partial<Omit<Row, Required>>;
  Update: Partial<Row>;
  Relationships: [];
};

type TransactionRow = {
  user_id: string; id: string; category_id: string; created_at: string;
  kind: "income" | "expense"; amount_paise: number; note: string | null; occurred_on: string;
  account_id: string; title: string; occurred_time: string; updated_at: string;
};

type Owned = { user_id: string; id: string };
type OwnerLink<Name extends string, Column extends string, Target extends string> = {
  foreignKeyName: Name; columns: ["user_id", Column]; isOneToOne: false;
  referencedRelation: Target; referencedColumns: ["user_id", "id"];
};
type WithLinks<T, Links> = Omit<T, "Relationships"> & { Relationships: Links };
type Account = Owned & {
  name: string; account_type: "cash" | "bank" | "wallet" | "credit" | "other" | "unassigned";
  custom_type: string | null;
  colour: string; icon: string; opening_balance_paise: number; opened_on: string; archived: boolean;
};
type Goal = Owned & {
  name: string; target_paise: number; saved_paise: number; target_date: string | null; contributed_paise: number;
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<{ user_id: string; display_name: string; created_at: string }, "display_name">;
      categories: Table<Owned & { name: string; kind: "income" | "expense" | "both" }, "name">;
      financial_accounts: Omit<Table<Account,"name" | "account_type">,"Update"> & {
        Update: Partial<Omit<Account,"id" | "user_id" | "opened_on">>;
      };
      transactions: Omit<Table<TransactionRow, "kind" | "amount_paise" | "category_id">, "Relationships"> & {
        Relationships: [
          OwnerLink<"transactions_user_id_category_id_fkey","category_id","categories">,
          OwnerLink<"transactions_user_id_account_id_fkey","account_id","financial_accounts">
        ];
      };
      account_transfers: WithLinks<Table<Owned & {
        source_account_id: string; destination_account_id: string; amount_paise: number; transferred_at: string; created_at: string;
        title: string | null; note: string | null;
      },"source_account_id" | "destination_account_id" | "amount_paise">,[
        OwnerLink<"account_transfers_user_id_source_account_id_fkey","source_account_id","financial_accounts">,
        OwnerLink<"account_transfers_user_id_destination_account_id_fkey","destination_account_id","financial_accounts">
      ]>;
      monthly_budgets: Table<{ user_id: string; month_start: string; limit_paise: number }, "month_start" | "limit_paise">;
      category_limits: Table<{ user_id: string; month_start: string; category_id: string; limit_paise: number }, "month_start" | "category_id" | "limit_paise">;
      savings_goals: Omit<Table<Omit<Goal,"contributed_paise">,"name" | "target_paise">,"Row" | "Update"> & {
        Row: Goal; Update: Partial<Omit<Goal,"id" | "user_id" | "contributed_paise">>;
      };
      goal_contributions: WithLinks<Omit<Table<Owned & {
        goal_id: string; amount_paise: number; contributed_at: string;
      },"goal_id" | "amount_paise">,"Update"> & { Update: { amount_paise?: number; contributed_at?: string } },
        [OwnerLink<"goal_contributions_user_id_goal_id_fkey","goal_id","savings_goals">]>;
      user_preferences: Table<{ user_id: string; appearance: "system" | "light" | "dark"; save_ai_history: boolean }>;
      ai_conversations: Table<Owned & { title: string; created_at: string },"title">;
      ai_messages: WithLinks<Table<Owned & {
        conversation_id: string; role: "user" | "assistant"; content: string; created_at: string;
      },"conversation_id" | "role" | "content">,[OwnerLink<"ai_messages_user_id_conversation_id_fkey","conversation_id","ai_conversations">]>;
    };
    Views: Record<never, never>;
    Functions: {
      account_balances_at: { Args: { as_of?: string }; Returns: { account_id: string; balance_paise: string }[] };
      financial_summary: { Args: { as_of?: string }; Returns: { total_balance_paise: string; month_income_paise: string; month_expense_paise: string }[] };
      consume_assistant_request: { Args: Record<never,never>; Returns: number };
    };
  };
};
