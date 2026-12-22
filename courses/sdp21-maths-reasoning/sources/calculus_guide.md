# Calculus: Differentiation and Integration

## Page 1: Power Rule of Differentiation
Differentiation measures the instantaneous rate of change or slope of a tangent line to a curve y = f(x).
The power rule states that d/dx(x^n) = n * x^(n - 1) for any real exponent n.
For a constant multiplier k, d/dx(k * x^n) = k * n * x^(n - 1).
The derivative of a constant c is always 0 because constants do not change.
The sum rule allows differentiating a polynomial term by term.

## Page 2: Worked Differentiation Example
Consider f(x) = 4x^2 + 3x - 9.
Term 1: d/dx(4x^2) = 4 * 2x^(2-1) = 8x.
Term 2: d/dx(3x) = 3 * 1x^(1-1) = 3.
Term 3: d/dx(-9) = 0.
Combining terms gives f'(x) = 8x + 3.
Critical point check: setting f'(x) = 0 finds stationary points where the slope is horizontal.

## Page 3: Indefinite Integration and Reverse Power Rule
Integration reverses differentiation and computes accumulated area under a curve.
The reverse power rule states integral of x^n dx = x^(n + 1) / (n + 1) + C, valid for n not equal to -1.
Always include the constant of integration C because any constant vanishes under differentiation.
Worked example: integral of (6x^2 + 4x + 5) dx = (6/3)x^3 + (4/2)x^2 + 5x + C = 2x^3 + 2x^2 + 5x + C.
Verification trick: differentiate your final answer and confirm it matches the original integrand.
# Calculus: Differentiation and Integration (Extended)

## Page 4: Product and Quotient Rules
Product rule: d/dx[u * v] = u'v + uv'.
Quotient rule: d/dx[u / v] = (u'v - uv') / v^2, for v != 0.

## Page 5: Chain Rule
Chain rule for composite functions: d/dx[f(g(x))] = f'(g(x)) * g'(x).

## Page 6: Maxima and Minima
At a local extremum, f'(x) = 0. If f''(x) > 0 it is a local minimum; if f''(x) < 0 it is a local maximum.

## Page 7: Definite Integrals and Fundamental Theorem
The definite integral from a to b of f(x) dx equals F(b) - F(a), where F'(x) = f(x).

## Page 8: Area Under a Curve
When f(x) >= 0 on [a, b], the definite integral gives the exact geometric area between y = f(x) and the x-axis.

## Page 9: Integration by Substitution
Let u = g(x), then du = g'(x) dx, transforming integral f(g(x))g'(x) dx into integral f(u) du.

## Page 10: Differential Equations Introduction
A first-order separable differential equation dy/dx = g(x)h(y) is solved by separating variables and integrating both sides.
