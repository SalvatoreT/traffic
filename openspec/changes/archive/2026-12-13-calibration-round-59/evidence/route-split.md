# Route split, PM peak, origins 974/971 to destination gates 1674/1726/1548/1717

Demand: target/r59/demand-r58-pass0.json. Seeds 1, 2, 3. Trips: entered at or after t=0. Class: first on-ramp station link used (stations "ramp on N"); "none" = no on-ramp link. Counts are means per seed.

Offered (demand file, veh/h): 974->1674 270.5; 974->1726 26.28; 974->1717 17.13; 974->1548 16.65; 971->1674 90.3; 971->1726 87; 971->1717 4.83; 971->1548 4.83. By origin: 974 330.56, 971 186.96; by destination: 1674 360.8, 1726 113.28, 1717 21.96, 1548 21.48; total 517.52.

### Trips by origin (mean trips per seed)

| key | 701 | 1320 | 1312 | 1556 | 1669 | other | none |
|---|---|---|---|---|---|---|---|
| 974 | 110.3 | 92.3 | 0.7 | 93.0 | 0.0 | 0.0 | 35.3 |
| 971 | 70.0 | 69.3 | 0.3 | 35.3 | 0.0 | 0.0 | 16.7 |
| all | 180.3 | 161.7 | 1.0 | 128.3 | 0.0 | 0.0 | 52.0 |
| completed | 166.7 | 156.7 | 0.7 | 128.3 | 0.0 | 0.0 | 4.3 |

### Trips by destination (mean trips per seed)

| key | 701 | 1320 | 1312 | 1556 | 1669 | other | none |
|---|---|---|---|---|---|---|---|
| 1674 | 113.7 | 97.3 | 1.0 | 128.3 | 0.0 | 0.0 | 33.3 |
| 1726 | 50.7 | 52.3 | 0.0 | 0.0 | 0.0 | 0.0 | 9.0 |
| 1548 | 8.7 | 6.7 | 0.0 | 0.0 | 0.0 | 0.0 | 5.3 |
| 1717 | 7.3 | 5.3 | 0.0 | 0.0 | 0.0 | 0.0 | 4.3 |
| all | 180.3 | 161.7 | 1.0 | 128.3 | 0.0 | 0.0 | 52.0 |
| completed | 166.7 | 156.7 | 0.7 | 128.3 | 0.0 | 0.0 | 4.3 |

### Trips by 10-minute entry bin (bin 0 = 0-10 min) (mean trips per seed)

| key | 701 | 1320 | 1312 | 1556 | 1669 | other | none |
|---|---|---|---|---|---|---|---|
| 0 | 29.7 | 27.7 | 0.0 | 19.3 | 0.0 | 0.0 | 1.0 |
| 1 | 30.0 | 31.3 | 0.0 | 28.7 | 0.0 | 0.0 | 0.3 |
| 2 | 30.7 | 32.0 | 0.0 | 24.0 | 0.0 | 0.0 | 1.3 |
| 3 | 31.7 | 30.0 | 0.3 | 26.7 | 0.0 | 0.0 | 0.7 |
| 4 | 36.0 | 31.0 | 0.0 | 21.7 | 0.0 | 0.0 | 1.7 |
| 5 | 22.3 | 9.7 | 0.7 | 8.0 | 0.0 | 0.0 | 47.0 |
| all | 180.3 | 161.7 | 1.0 | 128.3 | 0.0 | 0.0 | 52.0 |
| completed | 166.7 | 156.7 | 0.7 | 128.3 | 0.0 | 0.0 | 4.3 |

## Trip time of completed trips (s), end - entry

| class | dest | n/seed | mean | median |
|---|---|---|---|---|
| 701 | all | 166.7 | 447 | 429 |
| 701 | 1674 | 106.7 | 436 | 433 |
| 701 | 1726 | 46.7 | 406 | 401 |
| 701 | 1548 | 6.7 | 672 | 657 |
| 701 | 1717 | 6.7 | 698 | 694 |
| 1320 | all | 156.7 | 411 | 392 |
| 1320 | 1674 | 93.7 | 395 | 391 |
| 1320 | 1726 | 51.7 | 385 | 387 |
| 1320 | 1548 | 6.0 | 657 | 666 |
| 1320 | 1717 | 5.3 | 673 | 660 |
| 1312 | all | 0.7 | 430 | 430 |
| 1312 | 1674 | 0.7 | 430 | 430 |
| 1556 | all | 128.3 | 389 | 391 |
| 1556 | 1674 | 128.3 | 389 | 391 |
| none | all | 4.3 | 656 | 635 |
| none | 1548 | 2.7 | 625 | 625 |
| none | 1717 | 1.7 | 705 | 696 |

## Modal route, class 701: 64 of 500 completed trips over 3 seeds (81 distinct sequences)

Broadway 234 m > 51st Street 964 m > Telegraph Avenue 407 m > (unnamed) 520 m > Grove Shafter Freeway 2054 m > (unnamed) 796 m > Warren Freeway 1384 m

| # | link | street | class | len m | free s | mean s | excess s | n cars | downstream node (control) |
|---|---|---|---|---|---|---|---|---|---|
| 0 | 2357 | Broadway | primary | 33 | 3.0 | - | - | 0 | 975 (uncontrolled) |
| 1 | 2544 | Broadway | primary | 40 | 3.6 | 10.7 | 7.1 | 3367 | 649 (signal) |
| 2 | 4209 | Broadway | primary | 46 | 4.1 | 8.3 | 4.2 | 3659 | 705 (uncontrolled) |
| 3 | 2545 | Broadway | primary | 50 | 4.4 | 5.1 | 0.7 | 3145 | 1049 (uncontrolled) |
| 4 | 2497 | Broadway | primary | 23 | 2.1 | 2.0 | -0.1 | 3145 | 1030 (uncontrolled) |
| 5 | 2498 | Broadway | primary | 42 | 3.8 | 13.1 | 9.4 | 2937 | 1032 (signal) |
| 6 | 2477 | 51st Street | secondary | 91 | 6.8 | 11.1 | 4.3 | 2472 | 1036 (uncontrolled) |
| 7 | 2470 | 51st Street | secondary | 35 | 2.6 | 2.9 | 0.3 | 2477 | 1002 (uncontrolled) |
| 8 | 2475 | 51st Street | secondary | 78 | 5.8 | 7.2 | 1.3 | 2962 | 1017 (uncontrolled) |
| 9 | 2476 | 51st Street | secondary | 76 | 5.7 | 5.7 | 0.1 | 2939 | 1037 (uncontrolled) |
| 10 | 2471 | 51st Street | secondary | 37 | 2.8 | 3.1 | 0.4 | 2940 | 1024 (uncontrolled) |
| 11 | 2492 | 51st Street | secondary | 70 | 5.2 | 6.2 | 1.0 | 2956 | 1047 (uncontrolled) |
| 12 | 2491 | 51st Street | secondary | 39 | 2.9 | 3.1 | 0.2 | 2959 | 627 (two_way_stop) |
| 13 | 1598 | 51st Street | secondary | 115 | 8.6 | 9.2 | 0.6 | 2715 | 697 (uncontrolled) |
| 14 | 1695 | 51st Street | secondary | 53 | 3.9 | 8.7 | 4.8 | 2720 | 695 (signal) |
| 15 | 1694 | 51st Street | secondary | 82 | 6.1 | 7.3 | 1.2 | 2670 | 735 (uncontrolled) |
| 16 | 1699 | 51st Street | secondary | 29 | 2.2 | 2.2 | 0.0 | 2702 | 688 (uncontrolled) |
| 17 | 1702 | 51st Street | secondary | 53 | 4.0 | 4.6 | 0.7 | 2888 | 739 (uncontrolled) |
| 18 | 1703 | 51st Street | secondary | 43 | 3.2 | 3.7 | 0.5 | 2828 | 737 (uncontrolled) |
| 19 | 1698 | 51st Street | secondary | 33 | 2.5 | 3.4 | 1.0 | 2940 | 630 (uncontrolled) |
| 20 | 1701 | 51st Street | secondary | 66 | 4.9 | 6.6 | 1.7 | 1948 | 738 (uncontrolled) |
| 21 | 1700 | 51st Street | secondary | 64 | 4.8 | 24.8 | 20.0 | 1979 | 713 (signal) |
| 22 | 4171 | Telegraph Avenue | secondary | 81 | 9.0 | 18.2 | 9.1 | 2604 | 613 (signal) |
| 23 | 1631 | Telegraph Avenue | secondary | 36 | 2.6 | 5.3 | 2.7 | 2809 | 715 (uncontrolled) |
| 24 | 1675 | Telegraph Avenue | secondary | 74 | 5.5 | 6.4 | 0.8 | 2807 | 730 (uncontrolled) |
| 25 | 1673 | Telegraph Avenue | secondary | 38 | 2.8 | 3.4 | 0.6 | 2808 | 729 (uncontrolled) |
| 26 | 1671 | Telegraph Avenue | secondary | 46 | 3.4 | 7.5 | 4.1 | 3847 | 728 (uncontrolled) |
| 27 | 1677 | Telegraph Avenue | secondary | 46 | 3.5 | 15.4 | 11.9 | 3849 | 673 (signal) |
| 28 | 1679 | Telegraph Avenue | secondary | 30 | 2.2 | 4.2 | 2.0 | 4063 | 700 (uncontrolled) |
| 29 | 1603 | Telegraph Avenue | secondary | 57 | 4.3 | 8.5 | 4.3 | 4071 | 701 (signal) |
| 30 | 1609 | (unnamed) | motorway | 130 | 8.3 | 13.8 | 5.5 | 2972 | 704 (uncontrolled) |
| 31 | 2027 | (unnamed) | motorway | 179 | 11.5 | 12.8 | 1.4 | 2966 | 839 (uncontrolled) |
| 32 | 1946 | (unnamed) | motorway | 211 | 13.5 | 14.2 | 0.8 | 2969 | 840 (uncontrolled) |
| 33 | 4227 | Grove Shafter Freeway | motorway | 835 | 28.7 | 34.2 | 5.5 | 4818 | 1739 (uncontrolled) |
| 34 | 4291 | Grove Shafter Freeway | motorway | 1002 | 34.5 | 35.7 | 1.2 | 3413 | 1356 (uncontrolled) |
| 35 | 3296 | Grove Shafter Freeway | motorway | 217 | 7.5 | 10.5 | 3.1 | 5275 | 1357 (uncontrolled) |
| 36 | 3741 | (unnamed) | motorway | 796 | 27.4 | 29.4 | 2.0 | 2894 | 1553 (uncontrolled) |
| 37 | 4363 | Warren Freeway | motorway | 384 | 13.2 | 16.5 | 3.3 | 4815 | 1759 (uncontrolled) |
| 38 | 4381 | Warren Freeway | motorway | 481 | 16.6 | 17.7 | 1.1 | 3004 | 1557 (uncontrolled) |
| 39 | 3977 | Warren Freeway | motorway | 518 | 17.8 | 21.9 | 4.0 | 4153 | 1674 (uncontrolled, gate) |

Top 8 excess links (701): 1700 51st Street +20.0s -> node 713 (signal); 1677 Telegraph Avenue +11.9s -> node 673 (signal); 2498 Broadway +9.4s -> node 1032 (signal); 4171 Telegraph Avenue +9.1s -> node 613 (signal); 2544 Broadway +7.1s -> node 649 (signal); 4227 Grove Shafter Freeway +5.5s -> node 1739 (uncontrolled); 1609 (unnamed) +5.5s -> node 704 (uncontrolled); 1695 51st Street +4.8s -> node 695 (signal)
Sum over links (excl. entry link): free 302 s, experienced 425 s, excess 123 s.

## Modal route, class 1320: 192 of 470 completed trips over 3 seeds (41 distinct sequences)

Broadway 2111 m > (unnamed) 403 m > Grove Shafter Freeway 217 m > (unnamed) 796 m > Warren Freeway 1384 m

| # | link | street | class | len m | free s | mean s | excess s | n cars | downstream node (control) |
|---|---|---|---|---|---|---|---|---|---|
| 0 | 2357 | Broadway | primary | 33 | 3.0 | - | - | 0 | 975 (uncontrolled) |
| 1 | 2544 | Broadway | primary | 40 | 3.6 | 10.7 | 7.1 | 3367 | 649 (signal) |
| 2 | 4209 | Broadway | primary | 46 | 4.1 | 8.3 | 4.2 | 3659 | 705 (uncontrolled) |
| 3 | 2545 | Broadway | primary | 50 | 4.4 | 5.1 | 0.7 | 3145 | 1049 (uncontrolled) |
| 4 | 2497 | Broadway | primary | 23 | 2.1 | 2.0 | -0.1 | 3145 | 1030 (uncontrolled) |
| 5 | 2498 | Broadway | primary | 42 | 3.8 | 13.1 | 9.4 | 2937 | 1032 (signal) |
| 6 | 2461 | Broadway | primary | 102 | 9.1 | 12.9 | 3.8 | 2961 | 1033 (uncontrolled) |
| 7 | 2517 | Broadway | primary | 57 | 5.1 | 8.2 | 3.1 | 2963 | 1046 (signal) |
| 8 | 2490 | Broadway | primary | 74 | 6.6 | 8.6 | 2.0 | 3298 | 1028 (signal) |
| 9 | 4207 | Broadway | primary | 74 | 6.6 | 10.0 | 3.4 | 2715 | 991 (signal) |
| 10 | 2510 | Broadway | primary | 45 | 3.4 | 7.7 | 4.4 | 2493 | 1044 (signal) |
| 11 | 2488 | Broadway | primary | 34 | 2.2 | 3.2 | 1.0 | 1013 | 1045 (uncontrolled) |
| 12 | 4211 | Broadway | primary | 226 | 14.4 | 16.3 | 1.9 | 1010 | 1009 (two_way_stop) |
| 13 | 2548 | Broadway | primary | 25 | 1.6 | 1.6 | 0.0 | 1009 | 1059 (uncontrolled) |
| 14 | 2546 | Broadway | primary | 39 | 2.5 | 2.5 | -0.0 | 1024 | 996 (two_way_stop) |
| 15 | 4220 | Broadway | primary | 209 | 13.4 | 43.9 | 30.5 | 938 | 1026 (signal) |
| 16 | 2744 | Broadway | primary | 117 | 7.5 | 11.8 | 4.3 | 1067 | 982 (two_way_stop) |
| 17 | 2746 | Broadway | primary | 80 | 5.1 | 5.6 | 0.5 | 1098 | 1078 (two_way_stop) |
| 18 | 2748 | Broadway | primary | 67 | 4.3 | 4.8 | 0.5 | 1103 | 1104 (two_way_stop) |
| 19 | 4236 | Broadway | primary | 119 | 7.6 | 21.5 | 13.8 | 1085 | 1111 (signal) |
| 20 | 3329 | Broadway | primary | 56 | 3.6 | 6.7 | 3.1 | 1309 | 1353 (uncontrolled) |
| 21 | 3287 | Broadway | primary | 97 | 6.2 | 7.5 | 1.4 | 1309 | 1146 (two_way_stop) |
| 22 | 3327 | Broadway | primary | 22 | 1.4 | 2.1 | 0.7 | 1407 | 1348 (uncontrolled) |
| 23 | 3272 | Broadway | primary | 75 | 4.8 | 8.1 | 3.3 | 1418 | 1340 (uncontrolled) |
| 24 | 3306 | Broadway | primary | 17 | 1.1 | 2.7 | 1.6 | 1418 | 1351 (uncontrolled) |
| 25 | 3282 | Broadway | primary | 13 | 1.0 | 3.3 | 2.3 | 1418 | 1341 (signal) |
| 26 | 3260 | Broadway | primary | 77 | 4.9 | 13.3 | 8.4 | 1950 | 1342 (signal) |
| 27 | 3280 | Broadway | primary | 50 | 3.2 | 7.8 | 4.6 | 1190 | 1322 (uncontrolled) |
| 28 | 4282 | Broadway | primary | 145 | 9.3 | 10.7 | 1.4 | 1129 | 1319 (uncontrolled) |
| 29 | 3224 | Broadway | primary | 55 | 3.5 | 5.1 | 1.6 | 1048 | 1320 (two_way_stop) |
| 30 | 3270 | (unnamed) | motorway | 37 | 2.4 | 9.3 | 6.9 | 894 | 1321 (uncontrolled) |
| 31 | 3271 | (unnamed) | motorway | 165 | 10.5 | 15.6 | 5.1 | 1858 | 1347 (uncontrolled) |
| 32 | 4292 | (unnamed) | motorway | 202 | 12.9 | 13.8 | 0.9 | 1857 | 1356 (uncontrolled) |
| 33 | 3296 | Grove Shafter Freeway | motorway | 217 | 7.5 | 10.5 | 3.1 | 5275 | 1357 (uncontrolled) |
| 34 | 3741 | (unnamed) | motorway | 796 | 27.4 | 29.4 | 2.0 | 2894 | 1553 (uncontrolled) |
| 35 | 4363 | Warren Freeway | motorway | 384 | 13.2 | 16.5 | 3.3 | 4815 | 1759 (uncontrolled) |
| 36 | 4381 | Warren Freeway | motorway | 481 | 16.6 | 17.7 | 1.1 | 3004 | 1557 (uncontrolled) |
| 37 | 3977 | Warren Freeway | motorway | 518 | 17.8 | 21.9 | 4.0 | 4153 | 1674 (uncontrolled, gate) |

Top 8 excess links (1320): 4220 Broadway +30.5s -> node 1026 (signal); 4236 Broadway +13.8s -> node 1111 (signal); 2498 Broadway +9.4s -> node 1032 (signal); 3260 Broadway +8.4s -> node 1342 (signal); 2544 Broadway +7.1s -> node 649 (signal); 3270 (unnamed) +6.9s -> node 1321 (uncontrolled); 3271 (unnamed) +5.1s -> node 1347 (uncontrolled); 3280 Broadway +4.6s -> node 1322 (uncontrolled)
Sum over links (excl. entry link): free 255 s, experienced 400 s, excess 145 s.

## Modal route, class 1312: 1 of 2 completed trips over 3 seeds (2 distinct sequences)

Broadway 2056 m > (unnamed) 65 m > Broadway 43 m > (unnamed) 399 m > Grove Shafter Freeway 217 m > (unnamed) 796 m > Warren Freeway 1384 m

| # | link | street | class | len m | free s | mean s | excess s | n cars | downstream node (control) |
|---|---|---|---|---|---|---|---|---|---|
| 0 | 2357 | Broadway | primary | 33 | 3.0 | - | - | 0 | 975 (uncontrolled) |
| 1 | 2544 | Broadway | primary | 40 | 3.6 | 10.7 | 7.1 | 3367 | 649 (signal) |
| 2 | 4209 | Broadway | primary | 46 | 4.1 | 8.3 | 4.2 | 3659 | 705 (uncontrolled) |
| 3 | 2545 | Broadway | primary | 50 | 4.4 | 5.1 | 0.7 | 3145 | 1049 (uncontrolled) |
| 4 | 2497 | Broadway | primary | 23 | 2.1 | 2.0 | -0.1 | 3145 | 1030 (uncontrolled) |
| 5 | 2498 | Broadway | primary | 42 | 3.8 | 13.1 | 9.4 | 2937 | 1032 (signal) |
| 6 | 2461 | Broadway | primary | 102 | 9.1 | 12.9 | 3.8 | 2961 | 1033 (uncontrolled) |
| 7 | 2517 | Broadway | primary | 57 | 5.1 | 8.2 | 3.1 | 2963 | 1046 (signal) |
| 8 | 2490 | Broadway | primary | 74 | 6.6 | 8.6 | 2.0 | 3298 | 1028 (signal) |
| 9 | 4207 | Broadway | primary | 74 | 6.6 | 10.0 | 3.4 | 2715 | 991 (signal) |
| 10 | 2510 | Broadway | primary | 45 | 3.4 | 7.7 | 4.4 | 2493 | 1044 (signal) |
| 11 | 2488 | Broadway | primary | 34 | 2.2 | 3.2 | 1.0 | 1013 | 1045 (uncontrolled) |
| 12 | 4211 | Broadway | primary | 226 | 14.4 | 16.3 | 1.9 | 1010 | 1009 (two_way_stop) |
| 13 | 2548 | Broadway | primary | 25 | 1.6 | 1.6 | 0.0 | 1009 | 1059 (uncontrolled) |
| 14 | 2546 | Broadway | primary | 39 | 2.5 | 2.5 | -0.0 | 1024 | 996 (two_way_stop) |
| 15 | 4220 | Broadway | primary | 209 | 13.4 | 43.9 | 30.5 | 938 | 1026 (signal) |
| 16 | 2744 | Broadway | primary | 117 | 7.5 | 11.8 | 4.3 | 1067 | 982 (two_way_stop) |
| 17 | 2746 | Broadway | primary | 80 | 5.1 | 5.6 | 0.5 | 1098 | 1078 (two_way_stop) |
| 18 | 2748 | Broadway | primary | 67 | 4.3 | 4.8 | 0.5 | 1103 | 1104 (two_way_stop) |
| 19 | 4236 | Broadway | primary | 119 | 7.6 | 21.5 | 13.8 | 1085 | 1111 (signal) |
| 20 | 3329 | Broadway | primary | 56 | 3.6 | 6.7 | 3.1 | 1309 | 1353 (uncontrolled) |
| 21 | 3287 | Broadway | primary | 97 | 6.2 | 7.5 | 1.4 | 1309 | 1146 (two_way_stop) |
| 22 | 3327 | Broadway | primary | 22 | 1.4 | 2.1 | 0.7 | 1407 | 1348 (uncontrolled) |
| 23 | 3272 | Broadway | primary | 75 | 4.8 | 8.1 | 3.3 | 1418 | 1340 (uncontrolled) |
| 24 | 3306 | Broadway | primary | 17 | 1.1 | 2.7 | 1.6 | 1418 | 1351 (uncontrolled) |
| 25 | 3282 | Broadway | primary | 13 | 1.0 | 3.3 | 2.3 | 1418 | 1341 (signal) |
| 26 | 3260 | Broadway | primary | 77 | 4.9 | 13.3 | 8.4 | 1950 | 1342 (signal) |
| 27 | 3280 | Broadway | primary | 50 | 3.2 | 7.8 | 4.6 | 1190 | 1322 (uncontrolled) |
| 28 | 4282 | Broadway | primary | 145 | 9.3 | 10.7 | 1.4 | 1129 | 1319 (uncontrolled) |
| 29 | 3276 | (unnamed) | service | 65 | 9.6 | 7.9 | -1.8 | 88 | 1349 (uncontrolled) |
| 30 | 3279 | Broadway | residential | 43 | 2.8 | 10.6 | 7.8 | 35 | 1312 (all_way_stop) |
| 31 | 3226 | (unnamed) | motorway | 32 | 2.1 | 8.2 | 6.2 | 969 | 1321 (uncontrolled) |
| 32 | 3271 | (unnamed) | motorway | 165 | 10.5 | 15.6 | 5.1 | 1858 | 1347 (uncontrolled) |
| 33 | 4292 | (unnamed) | motorway | 202 | 12.9 | 13.8 | 0.9 | 1857 | 1356 (uncontrolled) |
| 34 | 3296 | Grove Shafter Freeway | motorway | 217 | 7.5 | 10.5 | 3.1 | 5275 | 1357 (uncontrolled) |
| 35 | 3741 | (unnamed) | motorway | 796 | 27.4 | 29.4 | 2.0 | 2894 | 1553 (uncontrolled) |
| 36 | 4363 | Warren Freeway | motorway | 384 | 13.2 | 16.5 | 3.3 | 4815 | 1759 (uncontrolled) |
| 37 | 4381 | Warren Freeway | motorway | 481 | 16.6 | 17.7 | 1.1 | 3004 | 1557 (uncontrolled) |
| 38 | 3977 | Warren Freeway | motorway | 518 | 17.8 | 21.9 | 4.0 | 4153 | 1674 (uncontrolled, gate) |

Top 8 excess links (1312): 4220 Broadway +30.5s -> node 1026 (signal); 4236 Broadway +13.8s -> node 1111 (signal); 2498 Broadway +9.4s -> node 1032 (signal); 3260 Broadway +8.4s -> node 1342 (signal); 3279 Broadway +7.8s -> node 1312 (all_way_stop); 2544 Broadway +7.1s -> node 649 (signal); 3226 (unnamed) +6.2s -> node 1321 (uncontrolled); 3271 (unnamed) +5.1s -> node 1347 (uncontrolled)
Sum over links (excl. entry link): free 263 s, experienced 412 s, excess 149 s.

## Modal route, class none: 5 of 13 completed trips over 3 seeds (7 distinct sequences)

Broadway 4039 m > Freeway Overpass 115 m > Caldecott Lane 318 m > Tunnel Road 1755 m

| # | link | street | class | len m | free s | mean s | excess s | n cars | downstream node (control) |
|---|---|---|---|---|---|---|---|---|---|
| 0 | 2357 | Broadway | primary | 33 | 3.0 | - | - | 0 | 975 (uncontrolled) |
| 1 | 2544 | Broadway | primary | 40 | 3.6 | 10.7 | 7.1 | 3367 | 649 (signal) |
| 2 | 4209 | Broadway | primary | 46 | 4.1 | 8.3 | 4.2 | 3659 | 705 (uncontrolled) |
| 3 | 2545 | Broadway | primary | 50 | 4.4 | 5.1 | 0.7 | 3145 | 1049 (uncontrolled) |
| 4 | 2497 | Broadway | primary | 23 | 2.1 | 2.0 | -0.1 | 3145 | 1030 (uncontrolled) |
| 5 | 2498 | Broadway | primary | 42 | 3.8 | 13.1 | 9.4 | 2937 | 1032 (signal) |
| 6 | 2461 | Broadway | primary | 102 | 9.1 | 12.9 | 3.8 | 2961 | 1033 (uncontrolled) |
| 7 | 2517 | Broadway | primary | 57 | 5.1 | 8.2 | 3.1 | 2963 | 1046 (signal) |
| 8 | 2490 | Broadway | primary | 74 | 6.6 | 8.6 | 2.0 | 3298 | 1028 (signal) |
| 9 | 4207 | Broadway | primary | 74 | 6.6 | 10.0 | 3.4 | 2715 | 991 (signal) |
| 10 | 2510 | Broadway | primary | 45 | 3.4 | 7.7 | 4.4 | 2493 | 1044 (signal) |
| 11 | 2488 | Broadway | primary | 34 | 2.2 | 3.2 | 1.0 | 1013 | 1045 (uncontrolled) |
| 12 | 4211 | Broadway | primary | 226 | 14.4 | 16.3 | 1.9 | 1010 | 1009 (two_way_stop) |
| 13 | 2548 | Broadway | primary | 25 | 1.6 | 1.6 | 0.0 | 1009 | 1059 (uncontrolled) |
| 14 | 2546 | Broadway | primary | 39 | 2.5 | 2.5 | -0.0 | 1024 | 996 (two_way_stop) |
| 15 | 4220 | Broadway | primary | 209 | 13.4 | 43.9 | 30.5 | 938 | 1026 (signal) |
| 16 | 2744 | Broadway | primary | 117 | 7.5 | 11.8 | 4.3 | 1067 | 982 (two_way_stop) |
| 17 | 2746 | Broadway | primary | 80 | 5.1 | 5.6 | 0.5 | 1098 | 1078 (two_way_stop) |
| 18 | 2748 | Broadway | primary | 67 | 4.3 | 4.8 | 0.5 | 1103 | 1104 (two_way_stop) |
| 19 | 4236 | Broadway | primary | 119 | 7.6 | 21.5 | 13.8 | 1085 | 1111 (signal) |
| 20 | 3329 | Broadway | primary | 56 | 3.6 | 6.7 | 3.1 | 1309 | 1353 (uncontrolled) |
| 21 | 3287 | Broadway | primary | 97 | 6.2 | 7.5 | 1.4 | 1309 | 1146 (two_way_stop) |
| 22 | 3327 | Broadway | primary | 22 | 1.4 | 2.1 | 0.7 | 1407 | 1348 (uncontrolled) |
| 23 | 3272 | Broadway | primary | 75 | 4.8 | 8.1 | 3.3 | 1418 | 1340 (uncontrolled) |
| 24 | 3306 | Broadway | primary | 17 | 1.1 | 2.7 | 1.6 | 1418 | 1351 (uncontrolled) |
| 25 | 3282 | Broadway | primary | 13 | 1.0 | 3.3 | 2.3 | 1418 | 1341 (signal) |
| 26 | 3260 | Broadway | primary | 77 | 4.9 | 13.3 | 8.4 | 1950 | 1342 (signal) |
| 27 | 3280 | Broadway | primary | 50 | 3.2 | 7.8 | 4.6 | 1190 | 1322 (uncontrolled) |
| 28 | 4282 | Broadway | primary | 145 | 9.3 | 10.7 | 1.4 | 1129 | 1319 (uncontrolled) |
| 29 | 3224 | Broadway | primary | 55 | 3.5 | 5.1 | 1.6 | 1048 | 1320 (two_way_stop) |
| 30 | 3275 | Broadway | tertiary | 30 | 1.9 | 5.2 | 3.3 | 146 | 1312 (all_way_stop) |
| 31 | 3228 | Broadway | tertiary | 29 | 1.8 | 6.7 | 4.9 | 101 | 1324 (uncontrolled) |
| 32 | 4284 | Broadway | tertiary | 179 | 11.4 | 14.0 | 2.6 | 103 | 1326 (two_way_stop) |
| 33 | 3232 | Broadway | tertiary | 560 | 35.8 | 40.6 | 4.8 | 264 | 1327 (uncontrolled) |
| 34 | 3234 | Broadway | tertiary | 23 | 1.5 | 1.4 | -0.1 | 256 | 1328 (uncontrolled) |
| 35 | 4359 | Broadway | tertiary | 237 | 15.1 | 15.3 | 0.2 | 263 | 1584 (uncontrolled) |
| 36 | 4405 | Broadway | tertiary | 872 | 55.7 | 68.7 | 13.0 | 268 | 1686 (signal) |
| 37 | 4384 | Freeway Overpass | tertiary | 94 | 6.0 | 11.8 | 5.8 | 1215 | 1694 (uncontrolled) |
| 38 | 4031 | Freeway Overpass | tertiary | 21 | 1.3 | 5.2 | 3.8 | 1215 | 1691 (two_way_stop) |
| 39 | 4021 | Caldecott Lane | tertiary | 59 | 3.7 | 9.2 | 5.5 | 1249 | 1538 (uncontrolled) |
| 40 | 3712 | Caldecott Lane | tertiary | 259 | 16.6 | 21.0 | 4.5 | 1245 | 1539 (two_way_stop) |
| 41 | 3768 | Tunnel Road | tertiary | 45 | 4.0 | 8.3 | 4.3 | 1975 | 1545 (two_way_stop) |
| 42 | 3724 | Tunnel Road | tertiary | 1310 | 117.1 | 128.3 | 11.1 | 1791 | 1546 (uncontrolled) |
| 43 | 3726 | Tunnel Road | tertiary | 324 | 29.0 | 34.4 | 5.5 | 1724 | 1547 (uncontrolled) |
| 44 | 3728 | Tunnel Road | tertiary | 77 | 6.9 | 9.0 | 2.1 | 1566 | 1548 (uncontrolled, gate) |

Top 8 excess links (none): 4220 Broadway +30.5s -> node 1026 (signal); 4236 Broadway +13.8s -> node 1111 (signal); 4405 Broadway +13.0s -> node 1686 (signal); 3724 Tunnel Road +11.1s -> node 1546 (uncontrolled); 2498 Broadway +9.4s -> node 1032 (signal); 3260 Broadway +8.4s -> node 1342 (signal); 2544 Broadway +7.1s -> node 649 (signal); 4384 Freeway Overpass +5.8s -> node 1694 (uncontrolled)
Sum over links (excl. entry link): free 454 s, experienced 644 s, excess 190 s.

## Time from entry to first shared link after the ramps

First link after the 701 ramp that is also after the 1320 ramp: link 3296 (Grove Shafter Freeway, class motorway, downstream node 1357 (uncontrolled)).
- class 701: all trips n/seed 166.7, mean 347 s, median 346 s; modal path only n/seed 21.3, mean 337 s, median 339 s (entry to exit of the common link)
- class 1320: all trips n/seed 156.7, mean 313 s, median 312 s; modal path only n/seed 64.0, mean 302 s, median 301 s (entry to exit of the common link)
- class 1312: all trips n/seed 0.7, mean 340 s, median 340 s; modal path only n/seed 0.3, mean 350 s, median 350 s (entry to exit of the common link)
