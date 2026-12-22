# SQL Fundamentals, Joins and Subqueries

## Page 1: SELECT, WHERE and ORDER BY
SQL (Structured Query Language) is the standard language for querying relational databases.
The SELECT clause specifies which columns to return, while FROM names the source table.
The WHERE clause filters individual rows before any grouping occurs.
Comparison operators include =, !=, <, >, <=, >=, BETWEEN, IN, and LIKE.
ORDER BY sorts the final result set using ASC (default) or DESC.

## Page 2: Aggregate Functions and GROUP BY
Aggregate functions compute a single summary value across multiple rows: COUNT(*), SUM(), AVG(), MIN(), and MAX().
GROUP BY partitions rows into groups sharing the same column values so aggregates run per group.
The HAVING clause filters groups after aggregation, whereas WHERE filters rows before aggregation.
Rule: every non-aggregated column in SELECT must appear in GROUP BY.

## Page 3: Relational Joins
An INNER JOIN returns only rows that have matching key values in both tables.
A LEFT JOIN (LEFT OUTER JOIN) returns all rows from the left table and matched rows from the right table, filling NULL when no match exists.
Joining three tables chains ON conditions, for example students JOIN enrollments ON student_id JOIN courses ON course_id.
Always qualify shared column names with table aliases (such as s.dept_id) to prevent ambiguous column errors.

## Page 4: Subqueries
A subquery is a SELECT statement nested inside another query's WHERE, FROM, or SELECT clause.
A scalar subquery returns a single value, such as WHERE cgpa > (SELECT AVG(cgpa) FROM students).
An IN subquery checks membership against a list of values returned by the inner query.
# SQL Fundamentals (Pages 5-10)

## Page 5: String and Date Functions
Common SQL scalar functions include UPPER(), LOWER(), LENGTH(), SUBSTR(), and DATE().

## Page 6: CASE Expressions
CASE WHEN condition THEN result ELSE fallback END enables conditional logic directly inside SELECT or ORDER BY.

## Page 7: Self Joins
A self join joins a table to itself using aliases, useful for hierarchical data like employees and managers.

## Page 8: EXISTS vs IN
EXISTS stops scanning as soon as one matching row is found, making it fast for correlated subqueries on large tables.

## Page 9: Constraints (UNIQUE, CHECK, DEFAULT)
UNIQUE prevents duplicate values; CHECK enforces domain rules such as CHECK (cgpa >= 0 AND cgpa <= 10).

## Page 10: Schema Design Checklist
Verify every table has a primary key, appropriate data types, foreign key constraints, and 3NF compliance.
