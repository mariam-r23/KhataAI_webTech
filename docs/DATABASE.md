# Database (MongoDB)

| Collection | Fields |
|---|---|
| users | id, name, shop_name, email (unique), password_hash, created_at |
| customers | id, user_id, name, name_key (unique per user), phone, balance, credit_limit, created_at |
| transactions | id, user_id, customer_id, type, amount, item, source, balance_after, created_at |
| stock_flags | id, user_id, item, resolved, flagged_at |
| reminder_log | user_id, customer_id, message, sent_at |
| counters | _id (collection name), seq (last numeric id) |

One user has many customers, and each customer has many transactions.
`balance` is what the customer owes: credit raises it, payment lowers it.
Saving and deleting entries run inside MongoDB transactions (Atlas supports this).

![ER diagram](diagrams/er.png)
