const instructions = (title, text, picture) => ({ title, text, picture });
const growmaxSteps = [
  instructions('Fit the dropper', 'Unscrew the cap and remove the seal before inserting the supplied dropper.', 'how-open'),
  instructions('Apply to the scalp', 'Use the amount your doctor prescribed. Apply to the affected scalp and spread with your fingertips.', 'how-dropper'),
  instructions('Follow the approved timing', 'The label describes use in the morning and at night if prescribed twice daily. Wash your hands after each application.', 'clock'),
];

export const serums = [
  {
    id: 'serum',
    name: 'Advanced Hair Serum',
    type: 'Scalp serum',
    maleFocused: true,
    image: '/images/serum.webp',
    source: 'https://manmatters.com/dp/26166956',
    description: 'A lightweight, dermatologically tested leave-on scalp serum with 3% Redensyl, 3% Procapil, 2% Anagain and rosemary extract. It’s formulated to support stronger, fuller-looking hair.',
    suitabilityIntro: 'This serum may suit adults noticing a gradual increase in hair fall, early thinning, or both.',
    label: {
      ingredients: 'Procapil, Redensyl, Anagain, rosemary, saw palmetto, moringa, and fenugreek.\n[remaining ingredients: copy from product label]',
      activeIngredientAndStrength: '3% Redensyl, 2% Anagain, 1% Aminexil',
      warnings: 'General safety guidance: Avoid use if you know you are allergic to an ingredient on the full pack label. Avoid applying to broken or irritated scalp. Stop use and ask a clinician if redness, itching or irritation develops.',
      howToUse: 'Apply to a clean, dry scalp in thinning areas. Massage gently with fingertips and leave on. Use once daily and apply to the scalp, not the hair strands in the morning after shower.',
      expectedTiming: 'Man Matters suggests using the serum consistently for at least 90 days before assessing progress. Visible changes vary from person to person.',
    },
    reviewAfter: { days: 90 },
    timeline: [
      { fromDay: 0, label: 'Early weeks', text: 'Follow the label directions as you get used to the routine. Visible changes can take time.' },
      { fromDay: 30, label: 'Month 2', text: 'It may still be early to judge how the serum is working for you. Visible changes vary.' },
      { fromDay: 60, label: 'Month 3', text: 'You’re approaching the manufacturer’s suggested review point. Changes, if any, may still be subtle.' },
      { fromDay: 90, label: 'Day 90 onward', text: 'Man Matters suggests assessing progress after at least 90 days. If thinning is still a concern, a clinician can help assess the cause.' },
    ],
    steps: [
      instructions('Let your scalp dry', 'The label directs once-daily use in the morning after a shower, on a clean, dry scalp.', 'clock'),
      instructions('Apply to the scalp', 'Use the supplied applicator and apply to the thinning areas of the scalp.', 'how-dropper'),
      instructions('Massage and leave on', 'Massage gently with your fingertips and leave the serum on.', 'how-apply'),
    ],
  },
  {
    id: 'growmax',
    name: '5% Minoxidil + Procapil (Growmax)',
    type: 'Medicated scalp treatment',
    maleFocused: true,
    image: '/images/growmax.webp',
    source: 'https://manmatters.com/dp/1613',
    description: 'A topical treatment containing 5% minoxidil and Procapil. The prescribing clinician sets the dose and frequency.',
    suitabilityIntro: 'Man Matters lists Growmax for stage 2 male pattern hair loss, which can include gradual thinning at the temples and along the front hairline.',
    suitabilityCautions: [
      {
        title: 'Sudden, patchy or unexplained hair loss',
        text: 'Have a clinician check the cause before starting Growmax.',
      },
      {
        title: 'Hair loss from tight hairstyles',
        term: 'traction alopecia',
        text: 'Reducing tension on the hair addresses the cause. Ask a clinician whether topical minoxidil has a role.',
      },
      {
        title: 'Scarred spots',
        term: 'possible scarring alopecia',
        text: 'Get an assessment first. Also check with a clinician before applying Growmax to a red, irritated or painful scalp.',
      },
      {
        title: 'Stress-related shedding',
        term: 'telogen effluvium',
        text: 'Ask a clinician to check what triggered the shedding and whether Growmax is appropriate.',
      },
    ],
    drug: 'minoxidil',
    label: {
      ingredients: 'Man Matters lists 5% minoxidil IP, 2% Procapil, 2-phenoxyethanol and an aqueous base. It describes the formula as alcohol-free.',
      activeIngredientAndStrength: 'Minoxidil 5% IP, a topical vasodilator.',
      warnings: 'Ask a clinician before use if you’re under 18, your hair loss is sudden, patchy or unexplained, or your scalp is irritated.\n[Full pack warnings: copy from product label]',
      howToUse: 'Apply to the affected areas of a dry scalp using the amount and schedule your clinician recommends. Wash your hands after applying and let the solution dry.',
      expectedTiming: 'Man Matters suggests assessing progress after 6–9 months of regular use. Visible changes vary. Review your progress with your prescriber.',
    },
    reviewAfter: { months: 9 },
    timeline: [
      { fromDay: 0, label: 'Early weeks', text: 'Some people notice temporary shedding after starting topical minoxidil. Results vary.' },
      { fromDay: 30, label: 'Months 2–3', text: 'Visible change can still be limited. Follow the schedule your prescriber gave you.' },
      { fromDay: 90, label: 'Months 4–6', text: 'Some people may notice their first fine hairs around months 3–4. Visible changes can take longer.' },
      { fromDay: 180, label: 'Month 6 onward', text: 'Man Matters suggests assessing progress after 6–9 months of regular use. Review any changes with your prescriber.' },
    ],
    steps: growmaxSteps,
  },
  {
    id: 'minoxifin',
    name: '5% Minoxidil + 0.1% Finasteride (Minoxifin)',
    type: 'Medicated scalp treatment',
    maleFocused: true,
    image: '/images/minoxifin.webp',
    source: 'https://manmatters.com/dp/p-minoxifin/2007083',
    description: 'An alcohol-free prescription scalp solution. Minoxidil is a vasodilator, and finasteride lowers DHT, a hormone linked to male pattern hair loss.',
    suitabilityIntro: 'Man Matters lists Minoxifin for adult men with stage 3 hair thinning on the Norwood scale. Thinning can be more noticeable at the temples or crown. Your clinician can confirm the pattern and advise whether Minoxifin suits you.',
    drug: 'minoxidil',
    label: {
      ingredients: 'Man Matters lists minoxidil and finasteride and describes the formula as alcohol-free.\n[Full ingredient list: copy from product label]',
      activeIngredientAndStrength: '5% minoxidil and 0.1% finasteride.',
      warnings: 'Man Matters lists Minoxifin for men aged 18 and over. Use as prescribed. Stop using it and contact your clinician if you develop irritation or worsening hair loss.\n[Full pack warnings: copy from product label]',
      howToUse: 'Use the spray or dropper your clinician recommends. Apply to the affected scalp and spread gently with your fingertips. The product listing gives 1 mL twice daily or as directed by your doctor. Wash your hands after applying.',
      expectedTiming: 'Some people may notice less hair fall after 2–4 months. Visible regrowth may take 4–6 months or longer. Around month 6, review your progress and discuss ongoing use with your prescriber.',
    },
    reviewAfter: { months: 6 },
    timeline: [
      { fromDay: 0, label: 'Early weeks', text: 'Some people notice temporary shedding after starting Minoxifin. Use it as directed by your prescriber.' },
      { fromDay: 60, label: 'Months 2–4', text: 'Some people may notice less hair fall during this period. Visible regrowth can take longer.' },
      { fromDay: 120, label: 'Months 4–6', text: 'Visible regrowth may take 4–6 months or longer. Changes vary from person to person.' },
      { fromDay: 180, label: 'Month 6 onward', text: 'Review your progress with your prescriber and discuss whether to continue or consider other options.' },
    ],
    applicationMethods: [
      {
        title: 'Spray applicator',
        steps: [
          instructions('Fit the spray pump', 'Insert the pump, screw it on tightly and remove the safety clip.', 'how-open'),
          instructions('Aim at your scalp', 'Point the pump at the affected areas of the scalp.', 'how-spray'),
          instructions('Apply and spread', 'Press the pump once and spread the solution gently with your fingertips. Follow your clinician’s instructions for the total amount.', 'how-apply'),
        ],
      },
      {
        title: 'Dropper applicator',
        steps: [
          instructions('Fit the dropper', 'Insert the supplied dropper into the bottle.', 'how-open'),
          instructions('Measure and apply', 'The directions list 1 mL on the affected scalp twice daily. Follow the amount and schedule your doctor prescribes.', 'how-dropper'),
          instructions('Spread evenly', 'Spread the solution gently with your fingertips.', 'how-apply'),
        ],
      },
    ],
  },
];

export const catalog = Object.fromEntries(serums.map((product) => [product.id, product]));
