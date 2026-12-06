type Table<Row, Required extends keyof Row = never> = {
  Row: Row;
  Insert: Pick<Row, Required> & Partial<Omit<Row, Required>>;
  Update: Partial<Row>;
  Relationships: [];
};

type TransactionRow = {
  user_id: string; id: string; category_id: string; created_at: string;
  kind: "income" | "expense"; amount_paise: number; note: string | null; occurred_on: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<{ user_id: string; display_name: string; created_at: string }, "display_name">;
      categories: Table<{ user_id: string; id: string; name: string }, "name">;
      transactions: Omit<Table<TransactionRow, "kind" | "amount_paise" | "category_id">, "Relationships"> & {
        Relationships: [{
          foreignKeyName: "transactions_user_id_category_id_fkey";
          columns: ["user_id", "category_id"];
          isOneToOne: false;
          referencedRelation: "categories";
          referencedColumns: ["user_id", "id"];
        }];
      };
      monthly_budgets: Table<{ user_id: string; month_start: string; limit_paise: number }, "month_start" | "limit_paise">;
      category_limits: Table<{ user_id: string; month_start: string; category_id: string; limit_paise: number }, "month_start" | "category_id" | "limit_paise">;
      savings_goals: Table<{
        user_id: string; id: string; name: string; target_paise: number; saved_paise: number; target_date: string | null;
      }, "name" | "target_paise">;
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
  };
};
