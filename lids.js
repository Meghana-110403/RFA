/* ============================================================
   SAFFRON | lids.js
   Illustrated tin lids: one landmark scene per cuisine.
   Each entry is [landmark name, SVG shapes on a 120 x 120 canvas].
   ============================================================ */
const LIDS = (() => {
    const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
    const sky  = c => `<rect width="120" height="120" fill="${c}"/>`;
    const sun  = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
    const box  = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
    const path = (d, c) => `<path d="${d}" fill="${c}"/>`;
    const line = (d, c, w = 2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const arch = (x, y, w, h, c) => path(`M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}z`, c);

    return {
        '': ['The whole world', sky('#f3b53f') +
            sun(60, 60, 39, '#2f7fb8') +
            path('M31 40c7-10 17-16 27-17l5 7-9 6 2 8-10 5-3 9-8-3-6 2zM45 62l12 2 7 8-6 10-3 14-8-6-2-14-5-8zM72 32l12-1c7 6 12 13 14 22l-7 3-5-6-9 2-6-8 5-6zM74 60l12-1 7 8-5 9-3 11-7-4-1-12-6-5z', '#6fae52') +
            line('M22 77C35 104 86 106 101 72', '#fff6df', 3) + path('M97 63l10 5-9 10z', '#c4321c')],

        Italian: ['Leaning Tower of Pisa', sky('#f6c98c') + sun(29, 36, 11, '#ec6a3c') +
            path('M0 88q30-16 62-6t58-6v44H0z', '#6d9448') +
            `<g transform="rotate(7 62 96)">${box(47, 34, 30, 64, '#fff7e8')}${box(51, 22, 22, 12, '#fff7e8')}` +
            each(5, r => box(45, 34 + r * 13, 34, 3, '#c9a77c') + each(4, i => arch(49 + i * 7, 39 + r * 13, 4, 7, '#8f6a4c'))) +
            each(3, i => arch(54 + i * 6, 25, 4, 7, '#8f6a4c')) + box(49, 20, 26, 3, '#c9a77c') + '</g>' +
            each(3, i => `<ellipse cx="${18 + i * 11}" cy="${84 - i % 2 * 4}" rx="4.5" ry="15" fill="#33592f"/>`) +
            path('M0 98q60-12 120 0v22H0z', '#4d7a36')],

        Indian: ['Taj Mahal', sky('#f59b6c') + sun(60, 48, 32, '#ffd08a') +
            each(2, i => { const x = i ? 98 : 16; return box(x, 44, 6, 48, '#fffaf0') + path(`M${x - 1} 44q4-12 8 0z`, '#fffaf0') + box(x - 1, 58, 8, 2, '#d9b8a0') + box(x - 1, 74, 8, 2, '#d9b8a0'); }) +
            box(30, 60, 60, 32, '#fffaf0') + box(46, 54, 28, 38, '#fff') +
            path('M47 54c-7-13 6-19 13-28 7 9 20 15 13 28z', '#fff') + line('M60 26v-7', '#c98a1c') +
            path('M32 60q-2-8 5-12 7 4 5 12zM78 60q-2-8 5-12 7 4 5 12z', '#fff') +
            arch(52, 62, 16, 30, '#b5715c') + each(2, i => arch(34 + i * 45, 64, 7, 10, '#c98f78') + arch(34 + i * 45, 79, 7, 11, '#c98f78')) +
            box(0, 92, 120, 28, '#3f8f8a') + box(8, 90, 104, 4, '#e9cdb4') + box(52, 97, 16, 23, '#9fd3c7')],

        Mexican: ['Chichén Itzá', sky('#3fb0ac') + sun(90, 33, 12, '#ffd34d') +
            path('M0 88h120v32H0z', '#d98a3a') +
            each(6, i => box(20 + i * 6, 82 - i * 8, 80 - i * 12, 9, i % 2 ? '#f0cd8c' : '#e2b56b')) +
            box(49, 29, 22, 14, '#f0cd8c') + box(46, 27, 28, 4, '#b9803e') + box(57, 34, 6, 9, '#6d3f22') +
            path('M54 43h12l4 48H50z', '#fbe5b4') + each(8, i => line(`M${53 - i * .3} ${48 + i * 5.5}h${14 + i * .6}`, '#c99850', 1)) +
            line('M20 105V76M20 95h-8V85M20 90h8V80', '#23683f', 6) + line('M101 108V84M101 100h-7v-7M101 97h7V88', '#23683f', 5)],

        Japanese: ['Mount Fuji', sky('#f9d5d0') + sun(83, 34, 14, '#db3328') +
            path('M4 86l40-48q8-5 16 0l44 48z', '#5a6fa5') + path('M44 38q8-5 16 0l13 14-7 5-6-5-7 7-8-7-7 5-6-4z', '#fff') +
            box(0, 85, 120, 35, '#7fb4c9') + each(3, i => line(`M${8 + i * 40} ${108 - i % 2 * 4}h16`, '#d6ebf0', 2)) +
            path('M32 60q28 6 56 0l1 7q-29 5-58 0z', '#c22a20') + box(37, 73, 46, 5, '#c22a20') + box(57, 66, 6, 8, '#c22a20') +
            path('M42 66h6l-1 38h-7zM72 66h6l2 38h-7z', '#c22a20') + box(38, 101, 11, 4, '#3b2530') + box(71, 101, 11, 4, '#3b2530')],

        Chinese: ['Temple of Heaven', sky('#f4c65a') + sun(27, 34, 10, '#e2512f') +
            box(43, 40, 34, 10, '#b32a22') + box(37, 56, 46, 10, '#b32a22') + box(33, 73, 54, 19, '#b32a22') +
            path('M60 21c5 11 14 17 24 20H36c10-3 19-9 24-20z', '#27508c') + path('M44 48h32q6 7 15 9H29q9-2 15-9z', '#27508c') + path('M38 64h44q6 8 16 10H22q10-2 16-10z', '#27508c') +
            sun(60, 20, 3.5, '#fff0b8') + each(3, i => box([36, 29, 22][i], [40, 56, 73][i], [48, 62, 76][i], 2, '#f7d774')) +
            each(5, i => box(37 + i * 10, 78, 6, 14, i === 2 ? '#5b1512' : '#e0744f')) +
            each(3, i => box(24 - i * 8, 92 + i * 6, 72 + i * 16, 6, i % 2 ? '#e4dccb' : '#fffaf0')) + box(0, 110, 120, 10, '#6d9448')],

        Thai: ['Wat Arun', sky('#7c4a9e') + sun(60, 50, 33, '#f59a58') +
            path('M56 26l4-14 4 14 4 22 8 20 6 24H38l6-24 8-20z', '#ffd36a') + each(5, i => box(53 - i * 3.200, 40 + i * 10, 14 + i * 6.400, 3, '#c97a2a')) +
            each(2, i => `<g transform="translate(${i ? 92 : 28} 0)">${path('M-2 58l2-10 2 10 4 16 5 18h-22l5-18z', '#f7b84a')}${box(-5, 72, 10, 2, '#b8661f')}${box(-8, 82, 16, 2, '#b8661f')}</g>`) +
            arch(55, 78, 10, 14, '#7a3420') + box(0, 92, 120, 28, '#35607f') +
            path('M22 101q30 11 70 0l10-10q-2 20-20 20H40q-13 0-18-10z', '#57251c') + path('M44 104q0-10 12-10h12q10 0 10 10z', '#e4574a')],

        French: ['Eiffel Tower', sky('#a9d3e8') + `<g fill="#fff">${`<ellipse cx="27" cy="42" rx="14" ry="5"/><ellipse cx="94" cy="33" rx="15" ry="5"/>`}</g>` +
            path('M0 88q60-10 120 0v32H0z', '#77a552') +
            path('M58.5 14h3l2 28 5 22 14 32H70q-2-13-10-13t-10 13H37.5l14-32 5-22z', '#7a4a35') +
            path('M57 58h6l2 9H55z', '#a9d3e8') + path('M54 72h12l1 4H53z', '#a9d3e8') +
            box(50, 65, 20, 4, '#54301f') + box(55, 42, 10, 3, '#54301f') + box(44, 78, 32, 4, '#54301f') +
            each(2, i => sun(i ? 100 : 20, 88, 11, '#3d7440') + sun(i ? 88 : 32, 93, 7, '#4f8a45')) + path('M50 120l5-22h10l5 22z', '#ead9ae')],

        Mediterranean: ['The Mediterranean coast', sky('#ffe2a6') + sun(33, 38, 12, '#f28a3c') +
            path('M66 72l12-22 14-8 28 6v30H66z', '#c98a5a') +
            each(3, i => box(82 + i * 11, 44 - i * 5, 11, 20 + i * 4, ['#fff', '#f7d9c0', '#fff'][i]) + path(`M${81 + i * 11} ${44 - i * 5}l6.5-6 6.5 6z`, '#cf5230') + box(86 + i * 11, 50 - i * 5, 3, 5, '#3c7f9c')) +
            box(0, 72, 120, 48, '#1f86a8') + each(5, i => line(`M${12 + i * 21} ${86 + i % 3 * 9}q4-4 8 0t8 0`, '#8fd0dc', 2)) +
            line('M46 90V46', '#6b3d22', 2.5) + path('M49 48q20 16 20 36H49z', '#fff') + path('M43 54q-14 14-14 30h14z', '#f28a3c') + path('M24 88h48q-5 12-14 12H36q-9 0-12-12z', '#a83222')],

        American: ['Golden Gate Bridge', sky('#f7b48a') + sun(60, 60, 20, '#ffe39c') +
            path('M0 76q20-20 42-8t40-2 38 2v30H0z', '#a87391') + box(0, 80, 120, 40, '#3b7f9b') +
            line('M0 48Q18 72 32 26Q60 96 88 26Q102 72 120 48', '#c23a22', 2.5) +
            each(9, i => { const x = 40 + i * 5, t = (x - 60) / 28; return line(`M${x} ${61 - 35 * t * t}V76`, '#c23a22', 1); }) +
            box(0, 75, 120, 5, '#c23a22') + each(2, i => { const x = i ? 84 : 28; return box(x, 22, 3, 74, '#d9482a') + box(x + 6, 22, 3, 74, '#d9482a') + each(4, k => box(x, 26 + k * 13, 9, 3, '#d9482a')) + box(x - 3, 94, 15, 7, '#7d5f62'); }) +
            each(3, i => line(`M${20 + i * 30} ${108 - i % 2 * 6}h16`, '#9accd6', 2))],

        'Middle Eastern': ['Old city at dusk', sky('#2d3a73') + path('M88 20a11 11 0 1 0 9 17 9 9 0 1 1-9-17z', '#ffe08a') + each(5, i => sun([20, 36, 72, 104, 14][i], [32, 20, 16, 52, 54][i], 1.300, '#ffe9b5')) +
            path('M0 92V70h14V62h16v12h60V60h14v10h16v22z', '#b96d45') +
            path('M34 64q-4-20 26-32 30 12 26 32z', '#2ba39b') + line('M60 32v-8', '#ffd56b') + box(32, 64, 56, 30, '#eec084') + box(32, 63, 56, 4, '#fbe0ae') +
            arch(51, 72, 18, 22, '#7a3a2c') + arch(37, 74, 8, 12, '#ffd56b') + arch(75, 74, 8, 12, '#ffd56b') +
            box(17, 40, 8, 54, '#eec084') + path('M16 40q5-14 10 0z', '#2ba39b') + box(14, 50, 14, 3, '#fbe0ae') +
            path('M0 94q32-12 64-2t56-4v32H0z', '#e09a55') + path('M0 106q40-10 120 2v12H0z', '#c97b3f')],

        Korean: ['Gyeongbokgung Palace', sky('#bfe0d2') + path('M0 72l24-28 18 18 24-32 26 32 12-10 16 20v20H0z', '#6fa38e') +
            box(38, 46, 44, 12, '#c2402c') + each(4, i => box(42 + i * 10, 48, 6, 9, '#2f7d6b')) +
            path('M36 32q24 4 48 0 5 9 16 12-40 6-80 0 11-3 16-12z', '#3a4358') + box(27, 68, 66, 13, '#c2402c') + each(6, i => box(31 + i * 10.5, 70, 6, 10, '#2f7d6b')) +
            path('M32 55q28 4 56 0 6 9 20 12-48 7-96 0 14-3 20-12z', '#3a4358') + line('M20 45q40 5 80 0M12 68q48 6 96 0', '#e7b84e', 1.5) +
            box(20, 80, 80, 20, '#e6dcc6') + each(3, i => arch(32 + i * 22, 84, 12, 16, '#584a44')) + box(0, 100, 120, 20, '#d6bd8c')],

        Greek: ['The Parthenon', sky('#58aede') + sun(92, 31, 10, '#ffe27a') +
            path('M20 46l40-18 40 18z', '#fffaf0') + path('M34 43l26-11 26 11z', '#e2cfae') + box(20, 46, 80, 7, '#f3e6cc') +
            each(7, i => box(23 + i * 11.5, 53, 6, 31, '#fffaf0') + box(26.5 + i * 11.5, 54, 1.5, 29, '#d9c5a2') + box(21.5 + i * 11.5, 53, 9, 2.5, '#fffaf0')) +
            box(17, 83, 86, 4, '#fffaf0') + box(12, 87, 96, 5, '#e2cfae') + path('M0 98l12-6h96l12 6v22H0z', '#c39a63') +
            each(4, i => sun([14, 32, 86, 106][i], [105, 109, 109, 104][i], [9, 7, 8, 10][i], '#66803a'))],

        Spanish: ['Windmills of La Mancha', sky('#ffcf6e') + sun(26, 40, 12, '#e8542b') +
            path('M0 82q36-18 70-6t50-6v50H0z', '#c98a34') + path('M54 50h26l5 48H49z', '#fffaf0') + path('M51 51q16-30 32 0z', '#3b4a7a') +
            arch(62, 82, 10, 16, '#3b4a7a') + box(64, 64, 6, 6, '#3b4a7a') +
            `<g transform="rotate(24 67 46)">${each(4, i => `<g transform="rotate(${i * 90} 67 46)">${line('M67 46V12', '#6b3a20', 2)}${box(68, 14, 9, 24, '#d8412b')}${line('M68 22h9M68 30h9', '#fffaf0', 1)}</g>`)}</g>` + sun(67, 46, 3.5, '#6b3a20') +
            path('M0 98q60-10 120 0v22H0z', '#a5662a') + each(4, i => line(`M${8 + i * 30} 110q8-4 16 0`, '#e0a64c', 2))],

        Vietnamese: ['Ha Long Bay', sky('#f7d9b0') + sun(60, 38, 12, '#ee6a45') +
            path('M36 80q0-34 9-37t11 17l4 20zM66 80q2-28 8-28t10 28z', '#8fb8a5') +
            path('M0 84V48q8-16 18-10t12 20l6 26zM80 84q2-44 14-50t18 12l8 12v26z', '#3f7a5c') + path('M0 60q12-8 18-22 12 6 12 20l6 26H22zM104 32q10 8 8 14l8 12v26h-10z', '#2f624a') +
            box(0, 82, 120, 38, '#2f8f94') + each(4, i => line(`M${6 + i * 30} ${110 - i % 2 * 5}h15`, '#93d2cc', 2)) +
            path('M58 91V50q20 6 22 36z', '#c8402a') + path('M55 91V58q-15 8-17 28z', '#dd5a35') + line('M59 62l17 5M59 73l20 5M54 69l-12 4M54 79l-15 2', '#8c2418', 1.300) + path('M32 90h54q-4 13-12 13H42q-8 0-10-13z', '#54301f')],

        African: ['Baobabs and Kilimanjaro', sky('#f58a3c') + sun(30, 48, 15, '#ffe07a') +
            path('M18 84l32-36q14-6 26 0l40 36z', '#7a4a6b') + path('M50 48q14-6 26 0l9 8-8 4-6-4-7 6-8-5-7 4-6-5z', '#fff3e0') +
            box(0, 82, 120, 38, '#d9a13b') + path('M0 100q60-12 120 2v18H0z', '#b0702a') +
            path('M78 104q5-20 2-40l10 6 8-8q-3 24 4 42z', '#5a2c1d') + line('M82 68L70 52M82 66l2-20M92 68l8-22M96 68l14-12M76 60l-10-1M103 60l10 4', '#5a2c1d', 3.5) +
            `<g fill="#4c7a35">${[[67, 50], [83, 43], [100, 43], [111, 54], [63, 60]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="10" ry="5"/>`).join('')}</g>` +
            path('M24 101q2-10 1-18h6q-1 10 2 18z', '#5a2c1d') + `<ellipse cx="28" cy="81" rx="11" ry="4" fill="#4c7a35"/>`],
    };
})();
