Demo app: the React project tracker in demo-app/ (built with npm run build). All three specs end on /settings.
Machine load (uptime 1/5/15-minute load averages): 35.89 33.11 30.42 at the start, 47.68 37.17 32.19 between the two scenarios, 36.96 36.75 32.63 at the end. The machine was busy with other work.

### delay0: login delay 0 ms, 5 runs per spec

| Measure | UI login every test | Old helper (seedToken function) | cy.seedToken (cy.session) |
|---|---|---|---|
| Per test, all 5 tests | 412 ms [399, 554] (n=25) | 64 ms [52, 161] (n=25) | 83 ms [69, 225] (n=25) |
| First test of a spec | 532 ms [517, 554] (n=5) | 148 ms [145, 161] (n=5) | 178 ms [170, 225] (n=5) |
| Tests 2 to 5 of a spec | 410 ms [399, 491] (n=20) | 62 ms [52, 71] (n=20) | 82 ms [69, 102] (n=20) |
| Spec duration (5 tests) | 2188 ms [2136, 2284] (n=5) | 404 ms [385, 435] (n=5) | 518 ms [475, 576] (n=5) |
| Whole `cypress run` wall clock | 6256 ms [5737, 6688] (n=5) | 4264 ms [4044, 5659] (n=5) | 4726 ms [3945, 4802] (n=5) |

### delay300: login delay 300 ms, 5 runs per spec

| Measure | UI login every test | Old helper (seedToken function) | cy.seedToken (cy.session) |
|---|---|---|---|
| Per test, all 5 tests | 683 ms [667, 853] (n=25) | 364 ms [357, 492] (n=25) | 78 ms [68, 510] (n=25) |
| First test of a spec | 815 ms [793, 853] (n=5) | 469 ms [441, 492] (n=5) | 485 ms [473, 510] (n=5) |
| Tests 2 to 5 of a spec | 679 ms [667, 724] (n=20) | 362 ms [357, 386] (n=20) | 76 ms [68, 147] (n=20) |
| Spec duration (5 tests) | 3568 ms [3508, 3606] (n=5) | 1929 ms [1891, 1987] (n=5) | 829 ms [763, 859] (n=5) |
| Whole `cypress run` wall clock | 7625 ms [7531, 11080] (n=5) | 6455 ms [6094, 9168] (n=5) | 5232 ms [4700, 5656] (n=5) |
