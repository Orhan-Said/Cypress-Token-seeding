
### delay0: login delay 0 ms, 5 runs per spec

| Measure | UI login every test | Old helper (seedToken function) | cy.seedToken (cy.session) |
|---|---|---|---|
| Per test, all 5 tests | 381 ms [374, 502] (n=25) | 58 ms [49, 115] (n=25) | 69 ms [61, 160] (n=25) |
| First test of a spec | 473 ms [461, 502] (n=5) | 105 ms [95, 115] (n=5) | 136 ms [122, 160] (n=5) |
| Tests 2 to 5 of a spec | 379 ms [374, 397] (n=20) | 55 ms [49, 63] (n=20) | 66 ms [61, 75] (n=20) |
| Spec duration (5 tests) | 1989 ms [1987, 2056] (n=5) | 333 ms [310, 366] (n=5) | 419 ms [378, 459] (n=5) |
| Whole `cypress run` wall clock | 6938 ms [6144, 8367] (n=5) | 4673 ms [4144, 7342] (n=5) | 5439 ms [3500, 5972] (n=5) |

### delay300: login delay 300 ms, 5 runs per spec

| Measure | UI login every test | Old helper (seedToken function) | cy.seedToken (cy.session) |
|---|---|---|---|
| Per test, all 5 tests | 644 ms [626, 735] (n=25) | 362 ms [348, 539] (n=25) | 64 ms [60, 464] (n=25) |
| First test of a spec | 725 ms [715, 735] (n=5) | 400 ms [399, 414] (n=5) | 426 ms [420, 464] (n=5) |
| Tests 2 to 5 of a spec | 641 ms [626, 656] (n=20) | 357 ms [348, 539] (n=20) | 63 ms [60, 76] (n=20) |
| Spec duration (5 tests) | 3298 ms [3279, 3304] (n=5) | 1852 ms [1809, 2162] (n=5) | 701 ms [674, 725] (n=5) |
| Whole `cypress run` wall clock | 6449 ms [6193, 7760] (n=5) | 5508 ms [4913, 7202] (n=5) | 3895 ms [3438, 11042] (n=5) |
