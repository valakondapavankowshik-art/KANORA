# Database Indexing, Transactions and Query Optimization

## Page 1: Primary Keys and Foreign Keys
A primary key uniquely identifies each row in a table and cannot contain NULL values.
A foreign key enforces referential integrity by referencing a primary key in another table.

## Page 2: B-Tree Indexes
An index speeds up SELECT lookups on large tables at the cost of extra storage and slower INSERT/UPDATE operations.
B-Tree indexes support equality (=) and range (<, >, BETWEEN) predicates efficiently.

## Page 3: ACID Transactions
ACID stands for Atomicity, Consistency, Isolation, and Durability.
Atomicity guarantees that a transaction either commits completely or rolls back completely.

## Page 4: SQL Views and CTEs
A VIEW is a saved virtual table defined by a SELECT query.
A Common Table Expression (WITH cte AS (...)) improves readability for complex multi-step queries.

## Page 5: Window Functions
Window functions such as ROW_NUMBER(), RANK(), and SUM() OVER (PARTITION BY dept_id) compute values across related rows without collapsing them.

## Page 6: NULL Handling in SQL
NULL represents missing or unknown data. Always test for NULL using IS NULL or IS NOT NULL, never = NULL.
COALESCE(col, default_val) returns the first non-NULL value.

## Page 7: Set Operations (UNION, INTERSECT, EXCEPT)
UNION combines results of two compatible SELECT queries and removes duplicates; UNION ALL keeps duplicates.

## Page 8: Query Execution Order
Logical SQL execution order: FROM/JOIN -> WHERE -> GROUP BY -> HAVING -> SELECT -> DISTINCT -> ORDER BY -> LIMIT.

## Page 9: Denormalisation Trade-offs
Analytical warehouses sometimes denormalise tables intentionally to reduce expensive multi-table joins during reporting.

## Page 10: SQL Injection Prevention
Always use parameterized queries (prepared statements) rather than string concatenation to prevent SQL injection attacks.
