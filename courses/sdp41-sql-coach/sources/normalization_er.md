# Database Normalisation and ER Diagrams

## Page 1: Why Normalisation Matters
Normalisation is the process of organising tables and columns to reduce data redundancy and prevent update, insert, and delete anomalies.
An insertion anomaly occurs when you cannot add a record because unrelated data is missing.
A deletion anomaly occurs when deleting one fact accidentally removes another independent fact.

## Page 2: First Normal Form (1NF)
First Normal Form (1NF) requires atomic values: every cell in a table must hold a single value, not a list or repeating group.
Each row must be uniquely identifiable by a primary key.
Example violation: storing "AI201, AI202" in one course_list cell violates 1NF; split into separate rows instead.

## Page 3: Second Normal Form (2NF)
A table is in Second Normal Form (2NF) if it is already in 1NF and has no partial dependency.
Partial dependency happens when a non-key attribute depends on only part of a composite primary key.
2NF removes partial dependencies by splitting attributes into separate tables keyed by the exact determinant.

## Page 4: Third Normal Form (3NF) and ER Diagrams
A table is in Third Normal Form (3NF) if it is in 2NF and has no transitive dependency (non-key attributes must depend only on the primary key, not on another non-key attribute).
In an Entity-Relationship (ER) diagram, entities are rectangles, attributes are ovals, and relationships are diamonds with cardinality (1:1, 1:N, M:N).
An M:N relationship is implemented in SQL using a junction/bridge table containing foreign keys to both entities.
