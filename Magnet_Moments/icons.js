const drawings={
 baby:'M12 30a20 20 0 1 1 40 0v5a20 20 0 0 1 -40 0ZM12 28a6 6 0 0 0 0 12m40 -12a6 6 0 0 1 0 12M32 10q-11 12 0 12 6 0 3 -5M23 32h2m14 0h2M26 41q6 6 12 0',
 clock:'M55 32a23 23 0 1 1 -46 0 23 23 0 1 1 46 0ZM32 17v16l10 6',
 calendar:'M9 15h46v39H9ZM9 26h46M21 9v12M43 9v12M22 39l7 6 13 -12',
 yes:'M9 32 25 48 55 16',no:'M14 14 50 50M14 50 50 14',
 plane:'M30 11q2 -8 5 0l1 15 21 10v6l-21 -6 -1 12 7 5v4l-10 -3 -10 3v-4l7 -5 -1 -12 -21 6v-6l22 -10Z',
 doctor:'M43 20a11 11 0 1 1 -22 0 11 11 0 0 1 22 0ZM10 55a22 19 0 0 1 44 0M32 41v14M25 48h14',
};
function icon(name){return '<svg aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"><path d="'+drawings[name]+'"/></svg>'}
