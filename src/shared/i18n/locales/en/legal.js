export default {
  zaloCallback: {
    title: 'Zalo Sign-In',
    backAccountBtn: 'Back to Account',
    backHomeBtn: 'Back to Home',
    completing: 'Completing Zalo sign-in…',
    cancelledErr: 'You cancelled or did not complete Zalo authorization.',
    missingCodeErr: 'Missing authorization code from Zalo. Please try signing in again.',
    expiredSessionErr: 'Zalo verification session is invalid or expired. Please try signing in again.',
    loginFailErr: 'Unable to sign in with Zalo right now.',
    invalidTokenErr: 'Server did not return a valid session token.',
    enteredToast: 'Signed in as {name}',
    successToast: 'Signed in with Zalo successfully.',
    incompleteErr: 'Could not complete Zalo sign-in.'
  },
  qrTrace: {
    loading: 'Loading traceability details…',
    browseTitle: 'Mova Fresh Batch Traceability Lookup',
    notFoundTitle: 'QR code not found',
    browseLead: 'Select a sample ingredient lot below to view harvest logs, quality inspection, and 0–4°C cold-chain transit to Ho Chi Minh City:',
    notFoundLeadPre: 'Code',
    notFoundLeadPost: 'is not in our system yet. Check the label on your box or try a sample lot:',
    kicker: 'Origin Traceability',
    lotCodeLabel: 'Lot Code',
    sampleNote: 'Sample traceability log for demonstration. On live deliveries, this page displays real-time prep & cold-chain logs recorded by Mova Fresh.',
    cook15Title: '15-Minute Cooking',
    multiDishNote: 'This ingredient is used across multiple dishes. Recipes are included inside your weekly plan.',
    minutesPill: '{minutes} min',
    sauceNote: 'Use the {sauce} packet inside the box. Basic pantry staples (salt, sugar, cooking oil) come from your kitchen.',
    originTitle: 'Lot Origin',
    coopLabel: 'Cooperative / Farm',
    locationLabel: 'Region',
    harvestRiceLabel: 'Harvest Date',
    harvestOtherLabel: 'Processing Date',
    notRecorded: 'Not recorded',
    processedAtLabel: 'Prep Date',
    peerValidationsLabel: 'Neighboring Farm Cross-Checks',
    peerCountUnit: '{count} checks',
    nearestTime: 'Latest {time}',
    inspectorLabel: 'Mova Fresh QC Inspector',
    inspectedVal: 'Verified',
    antibioticTest: 'Antibiotic residue test: {result}',
    antibioticNeg: 'negative (passed)',
    antibioticMissing: 'pending',
    trustScoreLabel: 'Trust Score',
    trustScoreVal: '{score} / 100',
    peerExplainNote: 'Neighboring farms cross-verify cultivation logs for full transparency from harvest to prep kitchen.',
    tempLogTitle: 'Cold-Chain Temperature Log',
    tempRangeMid: 'to',
    withinLimitNote: 'within safe limit {min}°C to {max}°C',
    overLimitNote: 'exceeded limit {min}°C to {max}°C',
    noColdChainNote: 'This ambient ingredient does not require cold-chain refrigeration.',
    shareTitle: 'Share & Earn',
    shareLeadPre: 'Share this page with friends and earn',
    shareLeadPost: 'Fresh Credit.',
    shareBtn: 'Share This Page',
    notLoggedInNote: 'You are not signed in yet to claim the reward.',
    loginRewardBtn: 'Sign in to claim reward',
    docTitleBase: 'Origin Traceability | Mova Fresh',
    sharePromptText: 'I just scanned the QR on my Mova Fresh box: {product} from {location}. View full traceability & 15-min recipes:',
    copyManual: 'Auto-copy blocked by browser. Copy this link manually: {url}',
    sharedGuestMsg: 'Shared. Sign in so Mova Fresh can credit your Fresh Credit reward.',
    sharedErrMsg: 'Shared. {msg}.',
    sharedRewardMsg: 'Shared. Mova Fresh added {amount} to your Fresh Credit (Promo balance).'
  },
  terms: {
    breadcrumbAria: 'Breadcrumb',
    homeLink: 'Home',
    breadcrumbCurrent: 'Terms of Service & Distance Selling',
    badgeOfficial: 'OFFICIAL LEGAL POLICY',
    badgeUpdated: 'Updated: 19/11/2026',
    h1: 'Terms of Use & Distance Selling Policy',
    subPre: 'Applies to all Prepaid Meal Plan subscriptions and recurring deliveries on the platform',
    legalBasisTitle: 'Applicable Legal Framework:',
    legalBasisItems: [
      'Law on Protection of Consumers’ Rights No. 19/2023/QH15 governing online transactions and continuous supply services.',
      'Government Decree No. 52/2024/NĐ-CP regulating cashless payments.',
      'Law on Credit Institutions No. 32/2024/QH15 and Circular No. 99/2025/TT-BTC on enterprise accounting standards.',
      'Government Decree No. 254/2026/NĐ-CP governing electronic VAT invoicing for recurring food deliveries.'
    ],
    articles: [
      {
        title: 'Article 1. Definitions & Service Nature',
        paragraphs: [
          '1.1. Mova Fresh is a chef-curated family meal-kit subscription service connecting fresh, 100% prepped farm ingredients from our standardized prep facility and Ho Chi Minh City cold hub straight to your kitchen.',
          '1.2. Every ingredient in the kit is washed, portioned to the gram for your household, vacuum-packed, and paired with Mova Fresh signature sauce packets so you can finish a balanced family meal in 15 minutes with 1 pan.',
          '1.3. Prepaid Meal Plan Rule: Service operates on a minimum 4-week (or 13-week) commitment cycle so farms and cold-chain logistics can be planned with zero waste. Single unscheduled meals are not sold separately.'
        ]
      },
      {
        title: 'Article 2. Prepaid Cashflow & Zero COD Policy',
        paragraphs: [
          '2.1. Advance Payment Principle: To safeguard freshness and eliminate agricultural spoilage, 100% of orders must be settled before production instructions enter the Mova Fresh prep kitchen. Mova Fresh strictly operates on a Zero COD prepaid policy.',
          '2.2. Accepted Payment Methods:'
        ],
        bullets: [
          { bold: 'Prepaid Meal Pack (Fresh Credit):', text: 'Purchase a fixed 4-week or 13-week Prepaid Meal Pack with package discounts. Fresh Credit is a closed-loop prepaid meal credit used solely for redeeming meals at Mova Fresh; non-withdrawable as cash and non-transferable (in compliance with Decree 52/2024/NĐ-CP).' },
          { bold: 'VietQR Bank Transfer:', text: 'Pay the full 4-week cycle upfront via dynamic QR linked directly to Mova Fresh’s official corporate bank account.' },
          { bold: 'Recurring Card / Payment Partner:', text: 'Link international cards or licensed payment partners (MoMo, ZaloPay, VNPAY). Each weekly charge runs automatically 72 hours before delivery.' }
        ]
      },
      {
        title: 'Article 3. 1-Tap Stop & 7-Business-Day Refund Guarantee',
        paragraphs: [
          '3.1. 1-Tap Stop Right: Pursuant to Article 27 of Consumer Protection Law 19/2023/QH15, customers have full freedom to tap "Stop Plan" or "Unlink Card / Payment Partner" anytime directly in Account Management with zero phone-call hurdles.',
          '3.2. 7-Business-Day Refund Promise: When stopping mid-cycle, Mova Fresh refunds 100% of prepaid meal funds corresponding to undelivered meals back to the original funding source within 7 business days.',
          '3.3. Discount Settlement Formula: Refund amount = Total amount paid for the pack − (Delivered meals × Standard non-discounted meal rate). Any positive remainder is refunded in full.'
        ]
      },
      {
        title: 'Article 4. Dish Swap Cutoff & Weekly Pause Rules',
        paragraphs: [
          '4.1. Factory Cutoff Time: To allow overnight prep and 0–4°C cold-chain dispatch, the deadline to swap dishes, update delivery address, or pause a week is 08:00 AM on D-2 (48 hours prior to delivery day).',
          '4.2. Weekly Pause Policy: Customers may pause up to 2 weeks per 4-week cycle. Paused weeks shift cleanly to the end of the cycle without penalty or loss of plan discounts.'
        ]
      },
      {
        title: 'Article 5. Renewal Notice Transparency & VAT E-Invoices',
        paragraphs: [
          '5.1. No Silent Large-Cycle Auto-Renewals: Mova Fresh sends an advance notification (via Zalo OA / SMS / Email) at least 7 business days before a 4-week cycle ends, displaying upcoming menus and amounts so you stay 100% in control.',
          '5.2. Electronic VAT Invoicing: Pursuant to Article 9 of Decree 254/2026/NĐ-CP, legal electronic VAT invoices are issued automatically per fulfilled delivery and sent to your registered email.'
        ]
      },
      {
        title: 'Article 6. Zero-Tolerance Allergen Filter & Food Safety',
        paragraphs: [
          '6.1. Mova Fresh enforces strict 100% exclusion of declared allergens and dietary restrictions captured in your household profile.',
          '6.2. 100% of meats, seafood, and vegetables are sanitized, vacuum-sealed, and shipped inside insulated cold-chain boxes maintaining 0°C – 4°C for up to 6 hours.'
        ]
      }
    ],
    contactSectionTitle: 'Article 7. Customer Support & Inquiries',
    contactIntro: 'For questions, delivery support, or ingredient quality feedback, please contact:',
    companyName: 'Mova Fresh Vietnam Clean Food Joint Stock Company',
    factoryAddr: 'Prep Kitchen: Hoa Thang, Buon Ma Thuot, Dak Lak',
    hubAddr: 'Distribution Hub: Tan Phong Ward, District 7, Ho Chi Minh City',
    hotlineLine: 'Kitchen Hotline: 1900 8899 (06:00 – 21:00 daily)',
    zaloOaLine: 'Zalo Official Account: Mova Fresh Official',
    emailLine: 'Support Email: hotro@movafresh.vn',
    footerRefundLink: 'View 7-Day Refund Policy ›',
    footerPlansLink: 'Start Designing Your Menu ›'
  },
  refund: {
    breadcrumbCurrent: 'Delivery, Returns & 7-Day Refund Policy',
    badgeGreen: '7-BUSINESS-DAY REFUND GUARANTEE',
    badgeLaw: 'Decree 254/2026/NĐ-CP',
    h1: 'Delivery, Returns & Refund Policy',
    sub: 'Strict 0–4°C cold-chain quality assurance, consumer rights protection, and transparent 7-business-day refunds.',
    s1Title: '1. Delivery Standards & 0–4°C Cold-Chain Logistics',
    s1p1: '1.1. Standard Insulated Box Spec (BB-THUNG-01): Each Mova Fresh meal-kit box features a 3-ply corrugated carton lined with thermal foil insulation and bio gel packs maintaining 0°C to 4°C continuously for 6 hours after leaving our Ho Chi Minh City hub.',
    s1p2: '1.2. Flexible Drop-Off When Away: If you are unavailable upon courier arrival, our courier follows your selected cold-chain handoff preference (apartment concierge/reception or apartment entrance drop-off) and captures clear photo proof. The 6-hour thermal box keeps every ingredient crisp and chilled.',
    s1p3: '1.3. Green Hour Slot & Weekly Cadence: Mova Fresh encourages choosing the Green Hour slot (06:00 – 08:00 AM) with an instant 15,000 VND discount to avoid traffic and get chilled kits straight to your kitchen faster. Plans deliver once per week.',
    s2Title: '2. Returns & 100% Quality Compensation',
    s2p1Intro: '2.1. Eligible 100% replacement / compensation cases:',
    s2Bullets: [
      'Vacuum-sealed trays arrive punctured or unsealed during transit.',
      'Produce is bruised or meat/fish fails freshness inspection.',
      'Missing or mismatched dishes compared to your locked weekly menu.',
      'Delivery delayed past the confirmed window without prior notice, impacting family dinner.'
    ],
    s2p2: '2.2. 2-Hour Fast Resolution: Simply take a photo of the affected tray and send it via Zalo OA or Hotline 1900 8899 within 24 hours of delivery. Mova Fresh offers your choice of two immediate remedies:',
    s2Options: [
      { bold: 'Option 1 (Express Replacement):', text: 'Courier dispatches fresh replacement ingredients within 2–3 hours inside Ho Chi Minh City.' },
      { bold: 'Option 2 (Full Meal Credit):', text: '100% of that meal’s value credited immediately to your Fresh Credit balance plus a courtesy voucher.' }
    ],
    s3Title: '3. 7-Business-Day Refund Promise When Stopping a Plan',
    s3p1: '3.1. Stop Anytime Right: Mova Fresh imposes zero lock-in contracts or cancellation penalties. Tap "1-Tap Stop Plan" anytime in your Account dashboard.',
    s3p2: '3.2. Refund Turnaround: Prepaid meal funds for undelivered, unlocked weeks are refunded 100% to your original bank account or payment method within 7 business days (excluding Saturdays, Sundays, and statutory public holidays).',
    s3p3Intro: '3.3. Transparent Refund Calculation:',
    calcFormula: 'Refund Amount = Total Prepaid Amount − (Delivered Meals × Standard Unbundled Meal Price)',
    calcExample: '*Example: You purchase a 4-week 20-meal Prepaid Meal Pack for 2,200,000 VND (standard listed price 130,000 VND/meal). After receiving 5 meals, you stop the plan. Your refund is 2,200,000 − (5 × 130,000) = 1,550,000 VND, transferred within 7 business days.',
    s4Title: '4. Per-Delivery Electronic VAT Invoicing (Decree 254/2026)',
    s4p1: '4.1. Legal Basis: Pursuant to Article 9 Clauses 1 and 3 of Decree 254/2026/NĐ-CP, recurring food meal kits are invoiced electronically per actual completed delivery.',
    s4p2: '4.2. Mova Fresh automatically generates a legal VAT e-invoice when delivery is confirmed and sends it to your registered email or Order Management tab.',
    s5Title: '5. Refund Support Channels',
    deptTitle: 'Mova Fresh Customer Care & Financial Reconciliation',
    hotline: 'Returns & Refunds Hotline: 1900 8899 (Ext. 1)',
    zalo: 'Zalo Official: Mova Fresh Official',
    email: 'Accounting Email: ketoan@movafresh.vn',
    hours: 'Service Hours: 06:00 – 21:00 (Monday to Sunday)',
    footerTermsLink: 'View Terms of Service ›',
    footerFaqLink: 'View Help Center (FAQs) ›'
  },
  privacy: {
    breadcrumbCurrent: 'Privacy Policy',
    badgeGreen: 'PERSONAL DATA PROTECTION',
    badgeLaw: 'Decree 13/2023/NĐ-CP',
    h1: 'Customer Privacy & Data Protection Policy',
    sub: 'Mova Fresh is committed to safeguarding your personal data, privacy rights, and household dietary preferences.',
    s1Title: '1. Purpose of Personal Data Collection',
    s1Intro: 'We collect only the minimum details necessary to personalize cooking and fulfill chilled deliveries:',
    s1Bullets: [
      { bold: 'Phone Number:', text: 'Used for secure OTP verification during checkout, order status alerts, and courier coordination.' },
      { bold: 'Delivery Address:', text: 'Used solely to optimize 0–4°C cold-chain routes within your selected delivery slot.' },
      { bold: 'Taste, Avoidance & Allergens:', text: 'Customizes chef menus and activates strict 100% exclusion filtering to protect your family’s health.' },
      { bold: 'Email (optional):', text: 'Delivers official VAT e-invoices and Mova Fresh Chef recipe newsletters (+15,000 VND meal credit reward).' }
    ],
    s2Title: '2. Strict Identity Masking (PII Protection)',
    s2p1: '2.1. Inside Our Prep Kitchen: Kitchen staff and line supervisors only view aggregated raw ingredient BOM quantities and anonymous tray codes. Customer names, phone numbers, and street addresses remain 100% hidden inside factory screens.',
    s2p2: '2.2. Last-Mile Courier Interface: Couriers only see delivery addresses and masked phone numbers (e.g., 0987***321) and never have access to your Fresh Credit balance or purchase history.',
    s3Title: '3. Zero Unauthorized Data Sharing',
    s3p1: '3.1. Mova Fresh strictly never sells, rents, or shares customer personal information with third parties for advertising or brokerage.',
    s3p2: '3.2. Necessary fields are shared strictly on a minimum-need basis with essential payment and authentication infrastructure providers.',
    s4Title: '4. Your Data Rights',
    s4Intro: 'Under Decree 13/2023/NĐ-CP on Personal Data Protection, you retain full rights at all times:',
    s4Bullets: [
      { bold: 'Access & Rectification:', text: 'Update phone numbers, addresses, and household dietary rules anytime in Account Settings.' },
      { bold: 'Marketing Opt-Out:', text: 'Unsubscribe from recipe newsletters via one click or mute Zalo notifications anytime.' },
      { bold: 'Deletion & Anonymization:', text: 'Request full deletion or anonymization of account records once your subscription concludes.' }
    ],
    s5Title: '5. Storage & Technical Security',
    s5p1: 'All traffic between your device and Mova Fresh servers is encrypted via SSL/TLS 256-bit standards alongside strict role-based access control.',
    s6Title: '6. Data Protection Officer (DPO) Contact',
    dpoTitle: 'Information Security & Legal Compliance — Mova Fresh Vietnam',
    dpoEmail: 'Data Requests Email: privacy@movafresh.vn',
    dpoHotline: 'Hotline: 1900 8899 (06:00 – 21:00 daily)',
    dpoSla: 'Response & resolution SLA for deletion requests: Within 72 business hours.',
    footerTermsLink: 'View Terms of Use ›',
    footerFaqLink: 'View Help Center ›'
  },
  faq: {
    breadcrumbCurrent: 'Help Center (FAQs)',
    badge: 'HELP CENTER & FAQS',
    h1: 'Frequently Asked Questions',
    lead: 'Quick answers about Mova Fresh Chef menus, fresh clean ingredients, Prepaid Meal Plans, and our transparent 7-day refund guarantee.',
    searchPlaceholder: 'Search keywords: swap, refund, allergy, delivery slot, invoice, sauce...',
    emptyPre: 'No questions matched your search',
    viewAllBtn: 'Show all questions',
    supportTitle: 'Still have questions?',
    supportDesc: 'Mova Fresh Chefs and Customer Care team are ready to help from 06:00 to 21:00 daily.',
    callBtn: 'Call 1900 8899',
    zaloBtn: 'Chat on Zalo Official',
    groups: {
      all: 'All Topics',
      menu: 'Menus & Mova Fresh Chefs',
      food: 'Clean Ingredients & Cold-Chain',
      payment: 'Prepaid Plans & Billing',
      delivery: 'Delivery, VAT Invoices & Refunds'
    },
    items: [
      {
        id: 'm1',
        groupId: 'menu',
        q: 'How does the "15 Minutes — 1 Pan" home meal promise work?',
        a: 'All meats, fish, and vegetables are 100% washed, pre-cut, vacuum-packed, and portioned to the gram by Mova Fresh Chefs. Paired with Mova Fresh signature sauce packets, simply pour into a hot pan and finish cooking in 10–12 minutes with zero messy chopping or complex seasoning.'
      },
      {
        id: 'm2',
        groupId: 'menu',
        q: 'Can I swap dishes in my weekly menu? When is the cutoff?',
        a: 'Yes! Tap "Swap" on any dish to explore cross-protein recommendations (beef, chicken, pork, fish) or open the full kitchen menu. You can swap dishes freely before the factory cutoff at 08:00 AM on D-2 (48 hours before delivery).'
      },
      {
        id: 'm3',
        groupId: 'menu',
        q: 'How does Mova Fresh handle spicy avoidance or seafood allergies?',
        a: 'Mova Fresh enforces a strict 100% Zero-Tolerance filter. As soon as you record allergens or restrictions in your survey or Profile tab, our system excludes every matching ingredient automatically and prioritizes gentle mild flavors for households with children.'
      },
      {
        id: 'm4',
        groupId: 'menu',
        q: 'Do I need to keep extra seasonings or special cookware at home?',
        a: 'Only everyday pantry staples every kitchen already keeps on hand (1–2 tbsp cooking oil, salt, water) plus a standard non-stick pan. We intentionally exclude basic salt/oil sachets to avoid waste and burst packets.'
      },
      {
        id: 'f1',
        groupId: 'food',
        q: 'Where do Mova Fresh ingredients come from?',
        a: '100% of ingredients are sourced from partner farms and vetted suppliers: herbal farm pork, lean beef loin, free-range chicken, VietGAP baby broccoli, Vung Tau sea cobia, organic ST25 rice, and seedless IQF lychees. Every delivery includes scannable QR lot traceability.'
      },
      {
        id: 'f2',
        groupId: 'food',
        q: 'Why does dessert feature IQF flash-frozen lychees instead of avocado?',
        a: 'Avocados require peeling, blending, and washing equipment — working against the 15-minute goal. Seedless IQF lychees flash-frozen at -40°C preserve 95% of natural vitamins and taste crisp and sweet after just 1 minute in a microwave or 5 minutes at room temperature.'
      },
      {
        id: 'f3',
        groupId: 'food',
        q: 'How are ingredients kept fresh during overnight transit?',
        a: 'Dedicated refrigerated trucks depart Mova Fresh prep kitchen at 18:00 and reach our Ho Chi Minh City hub before dawn. Boxes use 3-ply insulated cartons (BB-THUNG-01) with bio gel packs holding 0°C – 4°C steadily for 6 hours.'
      },
      {
        id: 'p1',
        groupId: 'payment',
        q: 'Am I locked into a contract or silent auto-renewals?',
        a: 'Never. Under Consumer Protection Law 19/2023, you can stop your plan or unlink your card / payment partner anytime with 1 tap inside your account. Mova Fresh always notifies you at least 7 business days before a cycle ends so you choose intentionally.'
      },
      {
        id: 'p2',
        groupId: 'payment',
        q: 'What is Fresh Credit? Can I get a cash refund when stopping a plan?',
        a: 'Fresh Credit is a closed-loop prepaid meal balance compliant with Circular 99/2025/TT-BTC and Decree 52/2024/NĐ-CP for redeeming meal plans with ~10% package savings. Whenever you stop a plan early, 100% of undelivered meal funds are refunded back to your bank source within 7 business days.'
      },
      {
        id: 'p3',
        groupId: 'payment',
        q: 'Why does Mova Fresh operate on a Zero COD prepaid basis?',
        a: 'Ingredients are freshly pre-prepped specifically for your household preferences and cannot be restocked if cancelled upon arrival. Zero COD prepayment eliminates agricultural spoilage and lets us keep meal prices lower.'
      },
      {
        id: 'p4',
        groupId: 'payment',
        q: 'How does the 100,000 VND friend referral reward work?',
        a: 'Dual-benefit referral: friends who subscribe using your referral code receive an instant 100,000 VND discount on their first order (across VietQR, Card, and Fresh Credit), while you earn +100,000 VND in Promo Fresh Credit once their first payment succeeds.'
      },
      {
        id: 'd1',
        groupId: 'delivery',
        q: 'What happens if I am not home when the chilled delivery arrives?',
        a: 'Our insulated box keeps food at 0–4°C for 6 hours. Choose "Drop with reception/security" or "Deliver at apartment entrance", and our courier always attaches clear delivery photo proof in your weekly view.'
      },
      {
        id: 'd2',
        groupId: 'delivery',
        q: 'How fast are refunds processed for undelivered meals?',
        a: 'Mova Fresh guarantees a 100% refund for undelivered meal funds within 7 business days from your 1-tap stop request, transferred directly back to your original payment source.'
      },
      {
        id: 'd3',
        groupId: 'delivery',
        q: 'Can individuals or corporate clients receive electronic VAT invoices?',
        a: 'Yes. Under Article 9 of Decree 254/2026/NĐ-CP, Mova Fresh automatically issues official electronic VAT invoices for every completed delivery and emails them directly to you.'
      }
    ]
  }
};
