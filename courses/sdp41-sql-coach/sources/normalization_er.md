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
# Normalisation and ER Diagrams (Pages 5-10)

## Page 5: Functional Dependencies
A functional dependency X -> Y means attribute X uniquely determines attribute Y.

## Page 6: Boyce-Codd Normal Form (BCNF)
A table is in BCNF if for every non-trivial functional dependency X -> Y, X is a superkey.

## Page 7: Weak Entities
A weak entity cannot be uniquely identified by its own attributes alone and depends on an identifying owner entity.

## Page 8: Cardinality Ratios
One-to-One (1:1), One-to-Many (1:N), and Many-to-Many (M:N) define how entity instances associate.

## Page 9: Converting ER Diagrams to Tables
Each strong entity becomes a table; 1:N relationships place the parent's primary key as a foreign key on the N-side table.

## Page 10: Avoiding Lossy Joins
Decomposition must be lossless-join and dependency-preserving so original data can be reconstructed accurately.
