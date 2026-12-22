# Probability, Matrices and Geometry Foundations

## Page 1: Sample Space and Basic Probability
Probability quantifies the likelihood of an event occurring, ranging from 0 (impossible) to 1 (certain).
For equally likely outcomes, P(A) = n(A) / n(S), where n(A) is favorable outcomes and n(S) is total sample space size.
The complement rule states P(not A) = 1 - P(A).

## Page 2: Conditional Probability and Independence
Conditional probability P(A | B) = P(A and B) / P(B), provided P(B) > 0.
Two events A and B are independent if and only if P(A and B) = P(A) * P(B).

## Page 3: Bayes' Theorem
Bayes' Theorem updates prior belief given new evidence: P(A | B) = [P(B | A) * P(A)] / P(B).
It is widely used in medical diagnostics, spam filtering, and machine learning classifiers.

## Page 4: Matrices and Matrix Addition
A matrix of order m x n has m rows and n columns.
Two matrices can be added or subtracted only when they have identical dimensions m x n, by operating element-wise.

## Page 5: Matrix Multiplication
Matrix multiplication A (m x p) * B (p x n) produces a matrix C of order m x n.
Each entry C[i][j] is the dot product of row i of A and column j of B.
Matrix multiplication is associative but generally NOT commutative (AB != BA).

## Page 6: Determinants and Inverse of a 2x2 Matrix
For a 2x2 matrix [[a, b], [c, d]], the determinant is det(A) = ad - bc.
A matrix is invertible if and only if det(A) != 0.
The inverse is A^(-1) = (1 / det(A)) * [[d, -b], [-c, a]].

## Page 7: Coordinate Geometry — Distance and Midpoint
The Euclidean distance between (x1, y1) and (x2, y2) is sqrt((x2 - x1)^2 + (y2 - y1)^2).
The midpoint is ((x1 + x2)/2, (y1 + y2)/2).

## Page 8: Slope and Equation of a Line
The slope m of a line through (x1, y1) and (x2, y2) is (y2 - y1) / (x2 - x1).
Slope-intercept form is y = mx + c, where c is the y-intercept.

## Page 9: Descriptive Statistics — Mean, Median, Mode
The arithmetic mean is the sum of all observations divided by the count n.
The median is the middle value when data is sorted; mode is the most frequent value.

## Page 10: Variance and Standard Deviation
Variance measures spread around the mean: sigma^2 = (1/n) * sum((xi - mu)^2).
Standard deviation sigma is the square root of variance and shares the same units as the data.
