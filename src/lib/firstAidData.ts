export type EmergencySeverity = 'critical' | 'urgent' | 'calm';

export type EmergencyCategory =
  | 'cardiac'
  | 'breathing'
  | 'bleeding'
  | 'burns'
  | 'bites'
  | 'neuro'
  | 'panic'
  | 'trauma'
  | 'heat'
  | 'poison'
  | 'allergy'
  | 'electric';

export interface EmergencyHelpline {
  id: string;
  number: string;
  label: string;
  labelAs: string;
  labelHi: string;
  description: string;
  region: 'National' | 'Assam' | 'Crisis';
  priority: number;
}

export interface EmergencyContact {
  id: string;
  name: string;
  relation: string;
  phone: string;
}

export interface FirstAidProtocol {
  id: string;
  category: EmergencyCategory;
  severity: EmergencySeverity;
  title: string;
  titleAs: string;
  titleHi: string;
  shortSummary: string;
  callImmediately: boolean;
  recommendedNumber: string;
  keywords: string[];
  steps: string[];
  stepsAs: string[];
  stepsHi: string[];
  doNot: string[];
  redFlags: string[];
  hasCprMetronome?: boolean;
  hasBreathingPacer?: boolean;
}

export const INDIA_ASSAM_HELPLINES: EmergencyHelpline[] = [
  {
    id: 'national-112',
    number: '112',
    label: 'National Emergency',
    labelAs: 'ৰাষ্ট্ৰীয় জৰুৰীকালীন সেৱা',
    labelHi: 'राष्ट्रीय आपातकाल',
    description: 'Police, Fire & Ambulance (all-in-one, 24×7)',
    region: 'National',
    priority: 1,
  },
  {
    id: 'ambulance-108',
    number: '108',
    label: 'Emergency Ambulance',
    labelAs: 'জৰুৰীকালীন এম্বুলেন্স (১০৮)',
    labelHi: 'आपातकालीन एम्बुलेंस (108)',
    description: 'Free 24×7 trauma & medical ambulance (Mrityunjoy 108 in Assam)',
    region: 'Assam',
    priority: 2,
  },
  {
    id: 'health-104',
    number: '104',
    label: 'Health Helpline (Sarathi)',
    labelAs: 'স্বাস্থ্য সহায় (১০৪ সাৰথি)',
    labelHi: 'स्वास्थ्य हेल्पलाइन (104)',
    description: 'Medical advice, doctor guidance & Assam health support',
    region: 'Assam',
    priority: 3,
  },
  {
    id: 'maternal-102',
    number: '102',
    label: 'Mother & Child Ambulance',
    labelAs: 'মাতৃ আৰু শিশু এম্বুলেন্স',
    labelHi: 'मातृ एवं शिशु एम्बुलेंस',
    description: 'Pregnancy, delivery & infant emergency transport',
    region: 'National',
    priority: 4,
  },
  {
    id: 'fire-101',
    number: '101',
    label: 'Fire & Rescue',
    labelAs: 'অগ্নিনিৰ্বাপক সেৱা',
    labelHi: 'अग्निशमन एवं बचाव',
    description: 'Fire, gas leak, smoke & trapped rescue',
    region: 'National',
    priority: 5,
  },
  {
    id: 'police-100',
    number: '100',
    label: 'Police Control',
    labelAs: 'আৰক্ষী নিয়ন্ত্ৰণ কক্ষ',
    labelHi: 'पुलिस कंट्रोल रूम',
    description: 'Immediate safety, violence & crime help',
    region: 'National',
    priority: 6,
  },
  {
    id: 'telemanas-14416',
    number: '14416',
    label: 'Mental Health Crisis (Tele-MANAS)',
    labelAs: 'মানসিক স্বাস্থ্য সহায় (টেলি-মানস)',
    labelHi: 'मानसिक स्वास्थ्य सहायता (टेली-मानस)',
    description: '24×7 free panic, severe stress & emotional crisis support',
    region: 'Crisis',
    priority: 7,
  },
  {
    id: 'women-181',
    number: '181',
    label: 'Women Helpline',
    labelAs: 'মহিলা সহায় নম্বৰ',
    labelHi: 'महिला हेल्पलाइन',
    description: '24×7 safety, distress & emergency support for women',
    region: 'Crisis',
    priority: 8,
  },
  {
    id: 'child-1098',
    number: '1098',
    label: 'Child Helpline',
    labelAs: 'শিশু সহায় নম্বৰ',
    labelHi: 'चाइल्ड हेल्पलाइन',
    description: '24×7 emergency aid for children in distress',
    region: 'Crisis',
    priority: 9,
  },
  {
    id: 'disaster-1077',
    number: '1077',
    label: 'District Disaster Control',
    labelAs: 'জিলা দুৰ্যোগ নিয়ন্ত্ৰণ',
    labelHi: 'जिला आपदा नियंत्रण',
    description: 'Flood, earthquake, storm & landslide emergencies',
    region: 'Assam',
    priority: 10,
  },
];

export const FIRST_AID_PROTOCOLS: FirstAidProtocol[] = [
  {
    id: 'cpr-cardiac-arrest',
    category: 'cardiac',
    severity: 'critical',
    title: 'Unresponsive / Not Breathing (CPR)',
    titleAs: 'অচেতন / উশাহ নোলোৱা (চিপিআৰ)',
    titleHi: 'बेहोश / सांस न चलना (सीपीआर)',
    shortSummary: 'Immediate chest compressions & emergency ambulance for cardiac arrest.',
    callImmediately: true,
    recommendedNumber: '108',
    hasCprMetronome: true,
    keywords: [
      'cpr', 'not breathing', 'stopped breathing', 'unresponsive', 'cardiac arrest', 'no pulse',
      'collapsed', 'heart stopped', 'unconscious',
      'উশাহ', 'অচেতন', 'হৃদযন্ত্ৰ', 'সাৰ নাই', 'বেহুশ', 'uxah', 'ocheton',
      'सांस नहीं', 'बेहोश', 'धड़कन', 'दिल रुक', 'saans nahi', 'behosh',
    ],
    steps: [
      'Ensure the area is safe. Tap the shoulders firmly and shout: "Are you okay?"',
      'Call 108 or 112 IMMEDIATELY (put phone on speaker so your hands stay free). Ask someone nearby to bring an AED if available.',
      'Check breathing for no more than 10 seconds. Gasping sounds are NOT normal breathing.',
      'Place the person flat on their back on a firm surface. Kneel beside the chest.',
      'Put the heel of one hand on the CENTER of the chest (lower half of breastbone) and interlock the other hand on top.',
      'Push HARD and FAST: 5–6 cm (2 inches) deep at 100–120 beats per minute (use the CPR beat tool below). Let the chest fully rise between pushes.',
      'Continue nonstop until the person moves/breathes normally, an AED arrives, or ambulance paramedics take over.',
    ],
    stepsAs: [
      'আশে-পাশে সুৰক্ষিত নে চাওক। কান্ধত ধৰি জোৰেৰে মাতক — "আপুনি ঠিকে আছেনে?"',
      'লগে লগে ১০৮ বা ১১২ ত ফোন কৰক (স্পীকাৰ অন ৰাখক)। ওচৰত কোনোবা থাকিলে AED আনিবলৈ কওক।',
      '১০ ছেকেণ্ডতকৈ বেছি সময় নলগাই উশাহ-নিশাহ চাওক।',
      'ৰোগীজনক কঠিন ঠাইত চিৎ কৰি শোৱাই দিয়ক।',
      'বুকুৰ ঠিক মাজভাগত হাতৰ তলুৱা ৰাখি ইখন হাত ওপৰত থওক।',
      'জোৰেৰে আৰু খৰকৈ প্ৰতি মিনিটত ১০০–১২০ বাৰ ৫–৬ চে.মি. তললৈ হেঁচক।',
      'এম্বুলেন্স নহালৈকে বা উশাহ ঘূৰি নহালৈকে বন্ধ নকৰিব।',
    ],
    stepsHi: [
      'आसपास की सुरक्षा जांचें। कंधे हिलाकर जोर से पूछें — "क्या आप ठीक हैं?"',
      'तुरंत 108 या 112 पर कॉल करें (स्पीकर ऑन रखें)।',
      '10 सेकंड के अंदर जांचें कि सामान्य सांस चल रही है या नहीं।',
      'व्यक्ति को सख्त सतह पर सीधा पीठ के बल लिटाएं।',
      'छाती के बिल्कुल बीच में एक हाथ की एड़ी रखें और दूसरा हाथ उसके ऊपर लॉक करें।',
      'सीधे जोर से और तेज दबाएं: 5–6 सेमी गहरा, 100–120 बार प्रति मिनट।',
      'एम्बुलेंस आने या सामान्य सांस लौटने तक लगातार जारी रखें।',
    ],
    doNot: [
      'Do NOT stop compressions for more than 10 seconds.',
      'Do NOT give water, food, or medicine to an unresponsive person.',
      'Do NOT bend your elbows — lock your arms straight and use body weight.',
    ],
    redFlags: [
      'No response to shouting or shoulder tap.',
      'No normal breathing or only occasional gasping.',
      'Blue/gray lips or face.',
    ],
  },
  {
    id: 'choking',
    category: 'breathing',
    severity: 'critical',
    title: 'Choking (Blocked Airway)',
    titleAs: 'ডিঙিত বস্তু লাগি উশাহ বন্ধ হোৱা',
    titleHi: 'गले में कुछ अटकना (दम घुटना)',
    shortSummary: '5 back blows + 5 abdominal thrusts for someone who cannot speak or cough.',
    callImmediately: true,
    recommendedNumber: '108',
    keywords: [
      'choking', 'choke', 'cant breathe', 'cannot breathe', 'stuck in throat', 'heimlich',
      'airway blocked', 'swallowed object', 'gasping',
      'ডিঙিত লাগিছে', 'উশাহ বন্ধ', 'খাদ্য লাগিছে', 'dingit',
      'गले में अटक', 'दम घुट', 'अटक गया', 'gale mein atak',
    ],
    steps: [
      'Ask "Are you choking?" If they can cough forcefully, encourage them to KEEP coughing — do not slap their back yet.',
      'If they CANNOT speak, cough, or breathe, call 108/112 (have someone else call while you act).',
      'Give 5 firm BACK BLOWS: stand to the side, lean them forward, and strike firmly between the shoulder blades with the heel of your hand.',
      'Give 5 ABDOMINAL THRUSTS (Heimlich): stand behind, wrap arms around waist, make a fist slightly above the navel, grab with other hand, and thrust inward & upward sharply.',
      'Alternate 5 back blows and 5 abdominal thrusts until the object clears.',
      'If they become unresponsive, lower them carefully to the ground and start CPR immediately.',
    ],
    stepsAs: [
      'জোৰে কাহিব পাৰিলে কাহি থাকিবলৈ দিয়ক।',
      'কথা ক\'ব বা উশাহ ল\'ব নোৱাৰিলে লগে লগে ১০৮/১১২ ত খবৰ দিয়ক।',
      'আগলৈ হালি লৈ কান্ধৰ হাড় দুডালৰ মাজত হাতৰ তলুৱাৰে ৫ বাৰ জোৰেৰে থপৰিয়াওক।',
      'পিছফালে থিয় হৈ নাভিৰ ঠিক ওপৰত মুঠি বান্ধি ৫ বাৰ ভিতৰলৈ আৰু ওপৰলৈ জোৰেৰে হেঁচক।',
      'বস্তুটো নোলালৈকে এই দুটা ক্ৰমে কৰি থাকক।',
      'অচেতন হ\'লে লগে লগে চিপিআৰ (CPR) আৰম্ভ কৰক।',
    ],
    stepsHi: [
      'यदि वे जोर से खांस सकते हैं, तो उन्हें खांसते रहने दें।',
      'बोलने या सांस लेने में असमर्थ हों तो तुरंत 108/112 कॉल करें।',
      'आगे झुकाकर कंधों के बीच हथेली की एड़ी से 5 तेज थपकियां (Back blows) दें।',
      'पीछे खड़े होकर नाभि से थोड़ा ऊपर मुट्ठी रखकर 5 बार अंदर और ऊपर की ओर जोर से दबाएं।',
      'वस्तु बाहर आने तक 5 थपकियां और 5 पेट दबाव दोहराते रहें।',
      'बेहोश होने पर तुरंत जमीन पर लिटाकर सीपीआर शुरू करें।',
    ],
    doNot: [
      'Do NOT blindly put fingers inside the mouth — you can push the object deeper.',
      'Do NOT give water to drink while choking.',
      'For infants under 1 year, DO NOT use abdominal thrusts (use 5 gentle back blows + 5 two-finger chest thrusts).',
    ],
    redFlags: [
      'Cannot speak, cough, or cry.',
      'Hands clutching throat, panicked eyes.',
      'Lips or fingernails turning blue.',
    ],
  },
  {
    id: 'heart-attack',
    category: 'cardiac',
    severity: 'critical',
    title: 'Heart Attack / Severe Chest Pain',
    titleAs: 'হাৰ্ট এটেক / বুকুৰ তীব্ৰ বিষ',
    titleHi: 'हार्ट अटैक / सीने में तेज दर्द',
    shortSummary: 'Keep them seated & calm, call 108 immediately, monitor for CPR.',
    callImmediately: true,
    recommendedNumber: '108',
    keywords: [
      'heart attack', 'chest pain', 'chest tightness', 'pain left arm', 'crushing chest',
      'sweating chest', 'cardiac', 'angina',
      'হাৰ্ট এটেক', 'বুকুৰ বিষ', 'বুকু বিষ', 'bukur bikh', 'heart',
      'हार्ट अटैक', 'सीने में दर्द', 'छाती में दर्द', 'seene mein dard',
    ],
    steps: [
      'Call 108 or 112 IMMEDIATELY. Do not wait to see if the pain goes away.',
      'Help the person sit down comfortably leaning slightly back (half-sitting position) with knees bent. Loosen tight clothing around the neck/chest.',
      'Keep them completely calm and resting — do NOT let them walk around or drive themselves.',
      'Ask if they take prescribed heart medicine (like nitroglycerin) and help them take it if prescribed to them.',
      'If alert, no aspirin allergy, no stomach bleeding, and no doctor prohibition, the emergency operator may advise chewing 1 adult aspirin (300–325 mg).',
      'Stay beside them. If they collapse and stop breathing normally, start CPR immediately.',
    ],
    stepsAs: [
      'লগে লগে ১০৮ বা ১১২ ত ফোন কৰক। বিষ কমিব বুলি অপেক্ষা নকৰিব।',
      'ৰোগীজনক শান্তকৈ আঁঠু অলপ ভাঁজ কৰি বহাই দিয়ক আৰু টাইট কাপোৰ ঢিলা কৰি দিয়ক।',
      'খোজ কাঢ়িবলৈ বা নিজে গাড়ী চলাবলৈ নিদিব।',
      'ডাক্তৰে দিয়া হৃদৰোগৰ দৰৱ (যেনে nitroglycerin) থাকিলে ল\'বলৈ সহায় কৰক।',
      'যদি অচেতন হৈ উশাহ বন্ধ হয়, লগে লগে চিপিআৰ (CPR) আৰম্ভ কৰক।',
    ],
    stepsHi: [
      'तुरंत 108 या 112 पर कॉल करें। दर्द कम होने का इंतजार न करें।',
      'रोगी को आराम से आधा बैठने की स्थिति में रखें और तंग कपड़े ढीले कर दें।',
      'उन्हें चलने-फिरने या खुद गाड़ी चलाने न दें।',
      'यदि डॉक्टर द्वारा दी गई हृदय की दवा पास है तो उसे लेने में मदद करें।',
      'अगर बेहोश होकर सांस बंद हो जाए तो तुरंत सीपीआर शुरू करें।',
    ],
    doNot: [
      'Do NOT let the person drive themselves to the hospital.',
      'Do NOT force them to walk, exercise, or lie completely flat if short of breath.',
      'Do NOT delay calling 108 for "gas" if chest pressure lasts more than 5 minutes.',
    ],
    redFlags: [
      'Squeezing pressure, fullness, or pain in center/left chest.',
      'Pain spreading to left arm, shoulder, jaw, neck, or back.',
      'Cold sweat, sudden dizziness, nausea, or shortness of breath.',
    ],
  },
  {
    id: 'snake-bite',
    category: 'bites',
    severity: 'critical',
    title: 'Snake Bite (Assam / India Protocol)',
    titleAs: 'সাপে কামুৰিলে (জৰুৰী প্ৰাথমিক চিকিৎসা)',
    titleHi: 'साँप का काटना (आपातकालीन प्राथमिक उपचार)',
    shortSummary: 'Keep calm & still, immobilize limb, rush immediately to anti-venom hospital.',
    callImmediately: true,
    recommendedNumber: '108',
    keywords: [
      'snake bite', 'snakebite', 'bitten by snake', 'venom', 'cobra', 'krait', 'viper',
      'সাপে কামুৰিছে', 'সাপ', 'sape kamurise', 'saap',
      'साँप ने काटा', 'सांप काटा', 'saamp ne kaata', 'snake',
    ],
    steps: [
      'Move the person calmly away from the snake. Do NOT try to catch, kill, or handle the snake.',
      'Call 108 or arrange immediate transport to the nearest hospital / PHC with Anti-Snake Venom (ASV).',
      'Keep the person COMPLETELY CALM and STILL — movement and panic speed up venom spread.',
      'Remove rings, bangles, watches, anklets, or tight clothing near the bite immediately before swelling begins.',
      'Immobilize the bitten limb with a loose splint/cloth sling and keep it at or slightly BELOW heart level.',
      'Note the exact TIME of the bite and briefly remember the snake’s color/pattern ONLY from a safe distance (or snap a distant photo if already safe).',
    ],
    stepsAs: [
      'ৰোগীজনক শান্তকৈ সাপটোৰ পৰা আঁতৰাই আনক। সাপটোক ধৰিবলৈ বা মাৰিবলৈ চেষ্টা নকৰিব।',
      'লগে লগে ১০৮ এম্বুলেন্স মাতি এণ্টি-ভেনম থকা ওচৰৰ চিকিৎসালয়লৈ লৈ যাওক।',
      'ৰোগীজনক সম্পূৰ্ণ শান্ত আৰু লৰচৰ নকৰাকৈ ৰাখক — ভয় বা দৌৰ-ধাপে বিষ বেগাই বিয়পায়।',
      'আঙুঠি, খাৰু, ঘড়ী বা টাইট কাপোৰ ফুলি উঠাৰ আগতেই খুলি পেলাওক।',
      'কামোৰা অঙ্গটো চিধাকৈ লৰচৰ নকৰাকৈ বান্ধি ৰাখক (বুকুৰ তলত)।',
      'কামোৰাৰ সঠিক সময়টো মনত ৰাখক।',
    ],
    stepsHi: [
      'व्यक्ति को शांत भाव से सांप से दूर ले जाएं। सांप को पकड़ने या मारने की कोशिश न करें।',
      'तुरंत 108 कॉल करें और नजदीकी एंटी-वेनम वाले अस्पताल जाएं।',
      'रोगी को बिल्कुल शांत और स्थिर रखें — घबराहट और हिलने-डुलने से जहर तेजी से फैलता है।',
      'सूजन आने से पहले अंगूठी, चूड़ी, घड़ी या तंग कपड़े तुरंत उतार दें।',
      'काटे गए अंग को हल्के सहारे (स्प्लिंट) से स्थिर रखें और हृदय के स्तर से नीचे रखें।',
      'काटने का सही समय नोट करें।',
    ],
    doNot: [
      'Do NOT cut the wound or try to suck out venom with your mouth.',
      'Do NOT tie a tight tourniquet/rope that cuts off blood flow.',
      'Do NOT apply ice, herbs, cow dung, or electric shock.',
      'Do NOT delay hospital anti-venom care for traditional remedies (ojha/bej).',
    ],
    redFlags: [
      'Drooping eyelids, blurred vision, slurred speech, or difficulty swallowing/breathing.',
      'Rapid swelling, severe pain, blistering, or bleeding from gums/bite.',
      'Extreme drowsiness, vomiting, or fainting.',
    ],
  },
  {
    id: 'severe-bleeding',
    category: 'bleeding',
    severity: 'critical',
    title: 'Severe Bleeding / Deep Cut',
    titleAs: 'অধিক ৰক্তক্ষৰণ / গভীৰ কটা ঘা',
    titleHi: 'अधिक खून बहना / गहरा घाव',
    shortSummary: 'Apply firm continuous direct pressure and call 108 immediately.',
    callImmediately: true,
    recommendedNumber: '108',
    keywords: [
      'bleeding', 'blood', 'deep cut', 'heavy bleeding', 'hemorrhage', 'wound', 'gash',
      'ৰক্তক্ষৰণ', 'তেজ ওলাইছে', 'কটা ঘা', 'tej olaise',
      'खून बह रहा', 'गहरा कट', 'रक्तस्राव', 'khoon',
    ],
    steps: [
      'Call 108 or 112 if bleeding is heavy, spurting, or won’t stop after 5 minutes of pressure.',
      'Protect your hands with clean gloves or a clean plastic bag if available.',
      'Press FIRMLY and CONTINUOUSLY directly onto the wound using a clean thick cloth or sterile gauze.',
      'If blood soaks through, do NOT remove the first cloth — layer another cloth firmly on top and keep pressing.',
      'Keep the person warm and lying down if they feel faint or dizzy (treat for shock).',
      'If a foreign object (glass/knife/metal) is stuck deep in the wound, do NOT pull it out — press gently around it.',
    ],
    stepsAs: [
      'অধিক বা তীব্ৰভাৱে তেজ ওলালে লগে লগে ১০৮ বা ১১২ ত ফোন কৰক।',
      'পৰিষ্কাৰ ডাঠ কাপোৰ বা গজ লৈ ঘাটোৰ ওপৰত একেলেথাৰিয়ে জোৰেৰে হেঁচি ধৰক।',
      'তেজে তিতি গ\'লে আগৰ কাপোৰখন নুগুচাব — তাৰ ওপৰতে আন এখন কাপোৰ দি হেঁচি ধৰক।',
      'ঘাৰ ভিতৰত কিবা সোমাই থাকিলে (কাঁচ বা লোহা) টানি নুলিয়াব।',
      'ৰোগীজনক গৰম কৰি শুৱাই ৰাখক।',
    ],
    stepsHi: [
      'खून तेजी से या लगातार बह रहा हो तो तुरंत 108/112 पर कॉल करें।',
      'साफ मोटे कपड़े या गॉज से घाव पर सीधा और लगातार मजबूत दबाव डालें।',
      'कपड़ा भीग जाए तो उसे हटाएं नहीं — उसके ऊपर दूसरा कपड़ा रखकर दबाए रखें।',
      'घाव में कांच या कोई वस्तु फंसी हो तो उसे न निकालें।',
      'चक्कर आ रहे हों तो रोगी को लिटा दें और गर्म रखें।',
    ],
    doNot: [
      'Do NOT keep lifting the cloth to "check" — it breaks forming clots.',
      'Do NOT remove large embedded objects.',
      'Do NOT wash out major spurting arterial wounds before stopping blood flow.',
    ],
    redFlags: [
      'Spurting bright-red blood or pooling blood on the floor.',
      'Pale, cold, sweaty skin, confusion, or fainting.',
      'Bleeding after a high-speed accident or deep chest/abdomen injury.',
    ],
  },
  {
    id: 'burns-scalds',
    category: 'burns',
    severity: 'urgent',
    title: 'Burns & Scalds (Fire / Hot Water / Oil)',
    titleAs: 'পোৰা বা গৰম পানী/তেল পৰিলে',
    titleHi: 'जलने या गर्म पानी/तेल पड़ने पर',
    shortSummary: 'Cool under clean running tap water for 20 full minutes. Never use ice or toothpaste.',
    callImmediately: false,
    recommendedNumber: '108',
    keywords: [
      'burn', 'burnt', 'burned', 'scald', 'hot water', 'boiling oil', 'fire burn', 'blister',
      'পোৰা', 'জুইত পোৰা', 'গৰম পানী', 'porise',
      'जल गया', 'जलने', 'गरम पानी', 'आग से जल', 'jal gaya',
    ],
    steps: [
      'Move away from the heat source safely. If clothes are on fire: STOP, DROP, and ROLL.',
      'Immediately cool the burn under cool (not icy) running tap water for 20 FULL MINUTES.',
      'Gently remove jewelry, watches, or loose clothing near the burn ONLY if not stuck to the skin.',
      'Cover loosely with clean plastic cling wrap or a clean non-fluffy cotton cloth.',
      'Call 108/112 if the burn is larger than your palm, deep/white/charred, on the face/hands/genitals/joints, or from electricity/chemicals.',
    ],
    stepsAs: [
      'তাপৰ উৎসৰ পৰা আঁতৰি আহক।',
      'পোৰা ঠাইখিনি লগে লগে ২০ মিনিট ধৰি ঠাণ্ডা (বৰফ নহয়) বোৱতী পানীৰে ধুই থাকক।',
      'ছালত লাগি নধৰা আঙুঠি বা ঘড়ী লাহেকৈ খুলি পেলাওক।',
      'পৰিষ্কাৰ পাতল কপাহী কাপোৰ বা ক্লিং ৰেপেৰে ঢাকক।',
      'হাতৰ তলুৱাতকৈ ডাঙৰ, গভীৰ বা মুখত পোৰা হ\'লে ১০৮ ত ফোন কৰক।',
    ],
    stepsHi: [
      'आग या गर्म चीज से सुरक्षित दूर हटें।',
      'जले हुए हिस्से को तुरंत 20 मिनट तक सामान्य ठंडे बहते पानी के नीचे रखें।',
      'अगर चिपके न हों तो गहने या घड़ी धीरे से उतार दें।',
      'साफ प्लास्टिक रैप या साफ सूती कपड़े से हल्का ढक दें।',
      'जलन हथेली से बड़ी, गहरी या चेहरे/हाथों पर हो तो 108 कॉल करें।',
    ],
    doNot: [
      'Do NOT apply toothpaste, butter, oil, turmeric, ghee, or raw egg.',
      'Do NOT put ice directly on a burn (causes frostbite tissue damage).',
      'Do NOT pop blisters or peel stuck clothing off burned skin.',
    ],
    redFlags: [
      'Burn larger than the patient’s palm or deep white/charred skin.',
      'Burns on face, airway, hands, feet, or genitals.',
      'Chemical or electrical burns, or coughing after smoke inhalation.',
    ],
  },
  {
    id: 'stroke-fast',
    category: 'neuro',
    severity: 'critical',
    title: 'Stroke — FAST Check',
    titleAs: 'ষ্ট্ৰোক (FAST পৰীক্ষা)',
    titleHi: 'स्ट्रोक — FAST जांच',
    shortSummary: 'Face drooping, Arm weakness, Speech slurred — Time to call 108 immediately.',
    callImmediately: true,
    recommendedNumber: '108',
    keywords: [
      'stroke', 'face drooping', 'slurred speech', 'arm weak', 'paralysis', 'sudden numbness',
      'brain attack', 'fast',
      'ষ্ট্ৰোক', 'পক্ষাঘাত', 'মুখ বেঁকা', 'stroke',
      'स्ट्रोक', 'लकवा', 'चेहरा टेढ़ा', 'आवाज लड़खड़ाना', 'lakwa',
    ],
    steps: [
      'F — FACE: Ask them to smile. Does one side droop?',
      'A — ARMS: Ask them to raise both arms. Does one arm drift downward?',
      'S — SPEECH: Ask them to repeat a simple sentence. Is speech slurred or strange?',
      'T — TIME: If ANY sign is present, call 108 or 112 IMMEDIATELY — every minute saves brain tissue.',
      'Note the exact time symptoms were first noticed (doctors need this for clot-busting treatment).',
      'Keep them resting calmly with head and shoulders slightly raised. Stay with them until help arrives.',
    ],
    stepsAs: [
      'মুখ (Face): হাঁহিবলৈ কওক — এফাল বেঁকা হৈছেনে?',
      'হাত (Arms): দুয়োখন হাত উঠাবলৈ কওক — এখন তললৈ নামি আহেনে?',
      'কথা (Speech): সাধাৰণ বাক্য এটা ক\'বলৈ কওক — কথা জড় হৈছেনে?',
      'সময় (Time): যিকোনো এটা লক্ষণ থাকিলে লগে লগে ১০৮/১১২ ত ফোন কৰক।',
      'লক্ষণ দেখাৰ সঠিক সময়টো মনত ৰাখক।',
    ],
    stepsHi: [
      'चेहरा (Face): मुस्कुराने को कहें — क्या एक तरफ चेहरा झुक रहा है?',
      'हाथ (Arms): दोनों हाथ उठाने को कहें — क्या एक हाथ नीचे गिर रहा है?',
      'बोली (Speech): एक सरल वाक्य बोलने को कहें — क्या बोली लड़खड़ा रही है?',
      'समय (Time): कोई भी संकेत दिखे तो तुरंत 108/112 कॉल करें।',
      'लक्षण शुरू होने का सही समय नोट करें।',
    ],
    doNot: [
      'Do NOT give food, water, or aspirin (could worsen a bleeding stroke).',
      'Do NOT let them "sleep it off" or wait to see if it improves.',
    ],
    redFlags: [
      'Sudden weakness or numbness on one side of face/arm/leg.',
      'Sudden confusion, trouble seeing, severe thunderclap headache, or loss of balance.',
    ],
  },
  {
    id: 'panic-attack',
    category: 'panic',
    severity: 'calm',
    title: 'Panic Attack / Severe Anxiety',
    titleAs: 'আতংক / পেনিক এটেক (শান্ত হওক)',
    titleHi: 'पैनिक अटैक / तेज घबराहट',
    shortSummary: 'You are safe right now. Slow 4-4 breathing & 5-4-3-2-1 grounding to calm down.',
    callImmediately: false,
    recommendedNumber: '14416',
    hasBreathingPacer: true,
    keywords: [
      'panic', 'panic attack', 'anxiety', 'anxious', 'cant calm down', 'hyperventilating',
      'racing heart', 'scared', 'overwhelmed', 'shaking', 'breathless panic', 'help calm',
      'ভয়', 'আতংক', 'পেনিক', 'ভয় লাগিছে', 'মন শান্ত', 'bhoy',
      'पैनिक', 'घबराहट', 'डर', 'एंजाइटी', 'घबरा रहा', 'ghabrahat',
    ],
    steps: [
      'Remind yourself clearly: "This feeling is intense, NOT dangerous. It will pass in a few minutes."',
      'Sit down with feet flat on the floor and shoulders dropped. Follow the slow breathing circle below (Inhale 4s → Exhale 4–6s).',
      '5-4-3-2-1 Grounding: Silently name 5 things you SEE, 4 you can TOUCH, 3 you HEAR, 2 you SMELL, 1 you TASTE.',
      'Sip cool water slowly or splash cool water gently on your wrists/face.',
      'If this is happening to someone else, speak softly in short, calm sentences. Stay beside them without crowding.',
      'If you need someone calm to talk to right now, call Tele-MANAS 14416 (free 24×7) or a trusted contact below.',
    ],
    stepsAs: [
      'নিজকে শান্তভাৱে কওক: "মই এতিয়া সুৰক্ষিত। এই ভয় কেইমিনিটমানতে আঁতৰি যাব।"',
      'তলত ভৰি থৈ বহক আৰু তলৰ উশাহ-নিশাহৰ চক্ৰটো অনুসৰণ কৰক (৪ ছে. উশাহ লওক → ৬ ছে. এৰি দিয়ক)।',
      'চাৰিওফালে চাওক: ৫টা দেখা বস্তু, ৪টা স্পৰ্শ কৰিব পৰা বস্তু, ৩টা শব্দ মনত ধৰক।',
      'অলপ ঠাণ্ডা পানী লাহেকৈ খাওক।',
      'সহায়ৰ বাবে ২৪×৭ বিনামূলীয়া টেলি-মানস (14416) ত ফোন কৰক।',
    ],
    stepsHi: [
      'खुद को शांत मन से याद दिलाएं: "मैं अभी सुरक्षित हूं। यह घबराहट कुछ मिनटों में गुजर जाएगी।"',
      'पैर जमीन पर टिकाकर बैठें और नीचे दिए गए ब्रीदिंग सर्कल के साथ धीरे सांस लें।',
      '5-4-3-2-1 विधि: 5 चीजें देखें, 4 चीजें छुएं, 3 आवाजें सुनें।',
      'थोड़ा ठंडा पानी धीरे-धीरे पिएं।',
      'किसी शांत विशेषज्ञ से बात करने के लिए टेली-मानस 14416 पर कॉल करें (24×7 निःशुल्क)।',
    ],
    doNot: [
      'Do NOT tell someone having a panic attack to "just calm down" harshly.',
      'Do NOT breathe into a paper bag.',
      'If crushing chest pain spreads to jaw/arm or never happened before, call 108 to rule out heart trouble.',
    ],
    redFlags: [
      'First-ever crushing chest pain radiating to arm/jaw/back → call 108 immediately.',
      'Thoughts of self-harm → call Tele-MANAS 14416 or 112 right now.',
    ],
  },
  {
    id: 'seizure-fits',
    category: 'neuro',
    severity: 'urgent',
    title: 'Seizure / Fits (Convulsions)',
    titleAs: 'মৃগী / ফিট্‌ছ হোৱা (Seizure)',
    titleHi: 'मिर्गी / दौरा पड़ना (Seizure)',
    shortSummary: 'Clear hard objects, cushion the head, time it, NEVER put anything in mouth.',
    callImmediately: false,
    recommendedNumber: '108',
    keywords: [
      'seizure', 'fit', 'fits', 'convulsion', 'epilepsy', 'shaking uncontrollably', 'foaming mouth',
      'মৃগী', 'ফিট্‌ছ', 'জ্বৰৰ ফিট্‌ছ',
      'मिर्गी', 'दौरा', 'daura', 'mirgi',
    ],
    steps: [
      'Stay calm and start a timer — note when the seizure started.',
      'Move sharp/hard furniture away from the person and place something soft (folded jacket/pillow) under their head.',
      'Loosen tight collars/buttons around the neck.',
      'Once shaking stops, gently roll them onto their SIDE (recovery position) to keep their airway clear.',
      'Call 108/112 if the seizure lasts MORE than 5 minutes, repeats back-to-back, happens in water, causes injury, or if they don’t wake up.',
    ],
    stepsAs: [
      'শান্ত থাকক আৰু সময়টো চাওক।',
      'ওচৰৰ কঠিন বা চোকা বস্তুবোৰ আঁতৰাই মূৰৰ তলত কোমল কাপোৰ/গাৰু দিয়ক।',
      'ডিঙিৰ টাইট কাপোৰ ঢিলা কৰি দিয়ক।',
      'কঁপনি বন্ধ হ\'লে লাহেকৈ কাতি কৰি শোৱাই দিয়ক।',
      '৫ মিনিটতকৈ বেছি সময় চলিলে লগে লগে ১০৮ ত ফোন কৰক।',
    ],
    stepsHi: [
      'शांत रहें और समय नोट करें।',
      'आसपास से सख्त/नुकीली चीजें हटाएं और सिर के नीचे नरम कपड़ा रखें।',
      'गले के तंग कपड़े ढीले करें।',
      'झटके रुकने पर धीरे से करवट पर (रिकवरी पोजीशन) लिटा दें।',
      'यदि दौरा 5 मिनट से अधिक चले तो तुरंत 108 कॉल करें।',
    ],
    doNot: [
      'Do NOT put spoons, keys, cloth, or fingers in their mouth (they will NOT swallow their tongue).',
      'Do NOT hold them down or restrain movements.',
      'Do NOT force water or shoes/onions under the nose.',
    ],
    redFlags: [
      'Seizure lasts longer than 5 minutes or a second seizure begins quickly.',
      'Difficulty breathing afterward, pregnancy, diabetes, or head injury.',
    ],
  },
  {
    id: 'electric-shock',
    category: 'electric',
    severity: 'critical',
    title: 'Electric Shock',
    titleAs: 'বিদ্যুৎ স্পৃষ্ট হ\'লে (Electric Shock)',
    titleHi: 'बिजली का झटका (Electric Shock)',
    shortSummary: 'Switch off main power FIRST — never touch a victim connected to live electricity.',
    callImmediately: true,
    recommendedNumber: '112',
    keywords: [
      'electric shock', 'electrocuted', 'shocked', 'live wire', 'current lagise', 'current',
      'বিদ্যুৎ', 'কাৰেণ্ট', 'কৰেন্ট',
      'करंट', 'बिजली का झटका', 'bijli',
    ],
    steps: [
      'DO NOT TOUCH the person until the electricity source is turned OFF at the main switch/breaker.',
      'If you cannot turn off power, use a completely DRY wooden stick, dry plastic chair, or dry rubber mat to push the wire away — never use wet or metal items.',
      'Once completely disconnected from power, call 108 or 112 immediately.',
      'Check responsiveness and breathing. If not breathing normally, start CPR immediately.',
      'If conscious, check for hidden burns (entry and exit points) and cool minor burns with clean running water.',
    ],
    stepsAs: [
      'প্ৰথমে মেইন চুইচ বন্ধ নকৰাকৈ ৰোগীজনক কদাপি স্পৰ্শ নকৰিব।',
      'চুইচ বন্ধ কৰিব নোৱাৰিলে শুকান কাঠ বা প্লাষ্টিকৰ লাঠীৰে তাঁৰডাল আঁতৰাওক।',
      'বিদ্যুৎ বিচ্ছিন্ন হ\'লে লগে লগে ১০৮ বা ১১২ ত ফোন কৰক।',
      'উশাহ নল\'লে লগে লগে চিপিআৰ (CPR) আৰম্ভ কৰক।',
    ],
    stepsHi: [
      'सबसे पहले मेन स्विच बंद किए बिना व्यक्ति को बिल्कुल न छुएं।',
      'यदि स्विच बंद न हो सके तो सूखी लकड़ी या प्लास्टिक से तार हटाएं।',
      'बिजली से अलग होने के बाद तुरंत 108 या 112 पर कॉल करें।',
      'सांस न चलने पर तुरंत सीपीआर शुरू करें।',
    ],
    doNot: [
      'Do NOT touch the person with bare hands while they are in contact with electricity.',
      'Do NOT use wet cloth, damp wood, or metal poles.',
    ],
    redFlags: [
      'Unconscious, not breathing, chest pain, or deep entry/exit burns.',
      'High-voltage wire contact — stay 10+ meters away until power company shuts it off.',
    ],
  },
  {
    id: 'allergic-reaction',
    category: 'allergy',
    severity: 'critical',
    title: 'Severe Allergic Reaction (Anaphylaxis)',
    titleAs: 'তীব্ৰ এলাৰ্জি (উশাহ-নিশাহত কষ্ট)',
    titleHi: 'गंभीर एलर्जी (सांस लेने में तकलीफ)',
    shortSummary: 'Swollen lips/throat or wheezing — call 108 immediately and assist prescribed auto-injector.',
    callImmediately: true,
    recommendedNumber: '108',
    keywords: [
      'allergy', 'allergic', 'anaphylaxis', 'swollen throat', 'swollen lips', 'hives',
      'epipen', 'bee sting allergy', 'wheezing',
      'এলাৰ্জি', 'ওঠ ফুলিছে', 'এলার্জি',
      'एलर्जी', 'होंठ सूजन', 'गले में सूजन', 'allergic reaction',
    ],
    steps: [
      'Call 108 or 112 IMMEDIATELY if lips/tongue/throat swell, voice turns hoarse, or breathing feels tight.',
      'If the person has a prescribed epinephrine auto-injector (EpiPen), help them inject it into the outer mid-thigh.',
      'Help them sit upright if breathing is hard, or lie flat with legs raised if feeling dizzy/faint.',
      'Loosen tight clothing around the neck and keep them calm.',
      'Stay beside them — if they stop breathing normally, start CPR immediately.',
    ],
    stepsAs: [
      'ওঠ, জিভা বা ডিঙি ফুলিলে বা উশাহ ল\'ব নোৱাৰিলে লগে লগে ১০৮ ত ফোন কৰক।',
      'তেওঁৰ Prescribed EpiPen থাকিলে উৰুৰ বাহিৰফালে ব্যৱহাৰ কৰাত সহায় কৰক।',
      'উশাহ ল\'ব অসুবিধা হ\'লে বহাই দিয়ক।',
    ],
    stepsHi: [
      'होंठ/जीभ/गला सूजने या सांस फूलने पर तुरंत 108 कॉल करें।',
      'यदि डॉक्टर का दिया एपीपेन (EpiPen) हो तो जांघ के बाहरी हिस्से पर लगाने में मदद करें।',
      'सांस लेने में कठिनाई हो तो सीधा बैठने में मदद करें।',
    ],
    doNot: [
      'Do NOT wait to see if antihistamine pills work for throat swelling or wheezing.',
      'Do NOT give food or drinks if throat is swelling.',
    ],
    redFlags: [
      'Swelling of tongue, lips, face, or throat.',
      'Wheezing, noisy breathing, hives spreading fast, or sudden drop in consciousness.',
    ],
  },
  {
    id: 'poisoning',
    category: 'poison',
    severity: 'critical',
    title: 'Poisoning / Chemical Swallowing',
    titleAs: 'বিষক্ৰিয়া / ভুলবশতঃ বিষ পান',
    titleHi: 'जहर / हानिकारक रसायन निगलना',
    shortSummary: 'Call 108/104 immediately. Do NOT induce vomiting. Keep the container for doctors.',
    callImmediately: true,
    recommendedNumber: '108',
    keywords: [
      'poison', 'poisoning', 'swallowed chemical', 'pesticide', 'bleach', 'acid', 'overdose',
      'medicine overdose', 'বিষ', 'বিষক্ৰিয়া', 'औषधि ओवरडोज', 'जहर', 'zahar',
    ],
    steps: [
      'Call 108 or 112 (or 104 for guidance) IMMEDIATELY. Tell them what was swallowed, how much, and when.',
      'Keep the bottle, packet, or medicine strip to show hospital doctors.',
      'If swallowed chemical is on skin or eyes, rinse thoroughly with clean running water for 15–20 minutes.',
      'If the person is conscious and breathing normally, keep them seated calmly. If unconscious but breathing, place on their side.',
      'If they stop breathing normally, start CPR immediately (avoid direct mouth-to-mouth if chemical is on lips).',
    ],
    stepsAs: [
      'লগে লগে ১০৮/১১২ (বা ১০৪) ত ফোন কৰক আৰু কি খাইছে তাৰ খবৰ দিয়ক।',
      'বটল বা দৰৱৰ পেকেটটো ডাক্তৰক দেখুৱাবলৈ লগত ৰাখক।',
      'ছালত বা চকুত লাগিলে ১৫–২০ মিনিট ধৰি পৰিষ্কাৰ পানীৰে ধুই দিয়ক।',
    ],
    stepsHi: [
      'तुरंत 108/112 (या 104) पर कॉल करें और क्या, कितना व कब निगला गया बताएं।',
      'बोतल या दवा का पैकेट डॉक्टर को दिखाने के लिए साथ रखें।',
      'त्वचा या आंखों पर लगे तो 15–20 मिनट बहते साफ पानी से धोएं।',
    ],
    doNot: [
      'Do NOT force vomiting — acids/chemicals burn the throat a second time.',
      'Do NOT give salt water, milk, or oil unless told directly by a doctor.',
    ],
    redFlags: [
      'Burns around mouth, chemical smell, vomiting, extreme drowsiness, or difficulty breathing.',
    ],
  },
  {
    id: 'dog-animal-bite',
    category: 'bites',
    severity: 'urgent',
    title: 'Dog / Animal Bite (Rabies Safety)',
    titleAs: 'কুকুৰ বা জন্তুৱে কামুৰিলে (ৰেবিজ সুৰক্ষা)',
    titleHi: 'कुत्ते या जानवर के काटने पर (रेबीज सुरक्षा)',
    shortSummary: 'Wash with soap & running water for 15 full minutes and visit a clinic for rabies vaccine.',
    callImmediately: false,
    recommendedNumber: '104',
    keywords: [
      'dog bite', 'cat bite', 'monkey bite', 'animal bite', 'rabies', 'scratch',
      'কুকুৰে কামুৰিছে', 'কুকুৰ', 'kukure',
      'कुत्ते ने काटा', 'जानवर ने काटा', 'kutte ne kaata', 'rabies',
    ],
    steps: [
      'Immediately wash the bite or scratch thoroughly under running water WITH SOAP for 15 FULL MINUTES.',
      'Apply gentle pressure with a clean cloth if bleeding.',
      'Apply an antiseptic solution (such as povidone-iodine) after washing.',
      'Visit a hospital or PHC the SAME DAY for rabies vaccination (PEP) and tetanus shot if needed.',
    ],
    stepsAs: [
      'লগে লগে চাবোন আৰু বোৱতী পৰিষ্কাৰ পানীৰে ১৫ মিনিট ধৰি ঘাটো ভালদৰে ধুই পেলাওক।',
      'তেজ ওলালে পৰিষ্কাৰ কাপোৰেৰে অলপ হেঁচি ধৰক।',
      'ৰেবিজ ভেকচিনৰ বাবে সেইদিনাই চিকিৎসালয়লৈ যাওক।',
    ],
    stepsHi: [
      'तुरंत साबुन और बहते साफ पानी से पूरे 15 मिनट तक घाव अच्छी तरह धोएं।',
      'खून बह रहा हो तो साफ कपड़े से हल्का दबाव दें।',
      'उसी दिन अस्पताल जाकर रेबीज वैक्सीन और टिटनेस का टीका लगवाएं।',
    ],
    doNot: [
      'Do NOT apply chili powder, turmeric, oil, or mud on the bite.',
      'Do NOT tightly close/stitch fresh deep bite wounds yourself.',
      'Do NOT ignore even small licks/scratches on broken skin.',
    ],
    redFlags: [
      'Deep bleeding bite, bite on face/head/hands, or stray/unknown animal.',
    ],
  },
  {
    id: 'fainting',
    category: 'neuro',
    severity: 'urgent',
    title: 'Fainting / Sudden Dizziness',
    titleAs: 'মূৰ ঘূৰাই অচেতন হোৱা (Fainting)',
    titleHi: 'चक्कर आकर बेहोश होना',
    shortSummary: 'Lay flat on back, raise legs 30 cm, loosen tight clothing, ensure fresh air.',
    callImmediately: false,
    recommendedNumber: '108',
    keywords: [
      'faint', 'fainted', 'fainting', 'dizzy', 'dizziness', 'passed out', 'lightheaded', 'blackout',
      'মূৰ ঘূৰাইছে', 'অচেতন', 'mur ghurise',
      'चक्कर', 'बेहोश हो गया', 'chakkar',
    ],
    steps: [
      'Catch or ease the person safely onto the floor flat on their back.',
      'Raise both legs about 30 cm (12 inches) above heart level using a pillow or bag.',
      'Loosen belts, collars, or tight clothing and make sure they have cool fresh air.',
      'They should wake up within 1–2 minutes. Keep them lying down for 5–10 minutes before slowly sitting up.',
      'If they do NOT wake up within 2 minutes, check breathing — call 108/112 and start CPR if not breathing normally.',
    ],
    stepsAs: [
      'ৰোগীজনক লাহেকৈ মাটিত চিৎ কৰি শোৱাই দিয়ক।',
      'গাৰু বা বেগ দি ভৰি দুখন ১ ফুটমান ওপৰলৈ তুলি ৰাখক।',
      'টাইট কাপোৰ ঢিলা কৰি মুকলি বতাহ দিবলৈ দিয়ক।',
      '২ মিনিটৰ ভিতৰত জ্ঞান নাহিলে লগে লগে ১০৮ ত ফোন কৰক।',
    ],
    stepsHi: [
      'व्यक्ति को सुरक्षित तरीके से सीधा पीठ के बल लिटा दें।',
      'तकिया या बैग रखकर पैरों को करीब 1 फुट ऊपर उठा दें।',
      'तंग कपड़े ढीले करें और ताजी हवा आने दें।',
      '2 मिनट में होश न आए तो तुरंत 108 पर कॉल करें।',
    ],
    doNot: [
      'Do NOT force them to stand up quickly.',
      'Do NOT slap their face or splash water into their mouth.',
    ],
    redFlags: [
      'Not waking within 2 minutes, chest pain, head injury from the fall, or pregnancy.',
    ],
  },
  {
    id: 'heat-stroke',
    category: 'heat',
    severity: 'urgent',
    title: 'Heat Stroke / Severe Dehydration',
    titleAs: 'হিট ষ্ট্ৰোক / অধিক গৰম লাগি অসুস্থ',
    titleHi: 'लू लगना / हीट स्ट्रोक',
    shortSummary: 'Move to shade immediately, cool neck/armpits with wet cloths, sip ORS if alert.',
    callImmediately: false,
    recommendedNumber: '108',
    keywords: [
      'heat stroke', 'heatstroke', 'sunstroke', 'dehydration', 'overheating', 'too hot', 'ors',
      'গৰম', 'লু', 'ডিহাইড্ৰেচন',
      'लू', 'हीट स्ट्रोक', 'गर्मी लग', 'डिहाइड्रेशन', 'loo lagna',
    ],
    steps: [
      'Move the person into cool shade or an air-conditioned / fan-cooled room immediately.',
      'Remove excess outer clothing.',
      'Cool the body quickly: sponge skin with cool wet cloths, fan vigorously, and place damp cool towels on neck, armpits, and groin.',
      'If fully alert and not vomiting, give small slow sips of cool water or ORS solution.',
      'Call 108 immediately if confused, slurring speech, vomiting repeatedly, very hot dry skin, or unconscious.',
    ],
    stepsAs: [
      'লগে লগে ছাঁ বা ফেন/এচি থকা ঠাণ্ডা ঠাইলৈ লৈ যাওক।',
      'ভিজা ঠাণ্ডা কাপোৰেৰে ডিঙি, কাষলতি আৰু গাটো মচি ফেনৰ বতাহ দিয়ক।',
      'সচেতন হ\'লে অলপ অলপকৈ ঠাণ্ডা পানী বা ORS খাবলৈ দিয়ক।',
      'বমি, অসংলগ্ন কথা বা অচেতন হ\'লে ১০৮ ত ফোন কৰক।',
    ],
    stepsHi: [
      'तुरंत छाया या ठंडे हवादार कमरे में ले जाएं।',
      'गीले ठंडे कपड़े से गर्दन, बगल और शरीर पोंछकर पंखा चलाएं।',
      'होश में हों तो थोड़ा-थोड़ा ठंडा पानी या ORS पिलाएं।',
      'उल्टी, भ्रम या बेहोशी हो तो तुरंत 108 कॉल करें।',
    ],
    doNot: [
      'Do NOT give liquids to a confused or semi-conscious person.',
      'Do NOT give alcohol, coffee, or very sugary soda.',
    ],
    redFlags: [
      'Confusion, agitation, fainting, rapid pulse, or hot dry skin without sweating.',
    ],
  },
  {
    id: 'fracture-sprain',
    category: 'trauma',
    severity: 'urgent',
    title: 'Fracture / Broken Bone / Sprain',
    titleAs: 'হাড় ভঙা বা মোচোকা খোৱা',
    titleHi: 'हड्डी टूटना या मोच',
    shortSummary: 'Keep the limb still & supported, apply wrapped cold pack, get medical X-ray.',
    callImmediately: false,
    recommendedNumber: '108',
    keywords: [
      'fracture', 'broken bone', 'sprain', 'twisted ankle', 'dislocated', 'fall injury', 'swollen leg',
      'হাড় ভাঙিছে', 'মোচোকা', 'ভৰি ফুলিছে',
      'हड्डी टूट', 'फ्रैक्चर', 'मोच', 'moch',
    ],
    steps: [
      'Keep the injured limb completely STILL — support it gently with a pillow, folded towel, or loose sling.',
      'Apply a cold pack or ice wrapped in a thin cloth for 15–20 minutes to reduce swelling and pain.',
      'Remove rings or watches near the injury if swelling is increasing.',
      'Call 108 if it involves the neck, spine, pelvis, thigh, bone poking through skin, or severe deformity.',
    ],
    stepsAs: [
      'আঘাত পোৱা অঙ্গটো লৰচৰ নকৰাকৈ গাৰু বা কাপোৰেৰে ধৰি ৰাখক।',
      'কাপোৰত মেৰিয়াই বৰফ ১৫–২০ মিনিট লগাওক।',
      'ডিঙি, পিঠি বা হাড় ওলাই অহা যেন দেখিলে ১০৮ ত ফোন কৰক।',
    ],
    stepsHi: [
      'चोटिल हिस्से को बिल्कुल स्थिर रखें और तकिए या कपड़े का सहारा दें।',
      'सूजन कम करने के लिए कपड़े में लिपटी बर्फ 15–20 मिनट लगाएं।',
      'गर्दन, रीढ़ या हड्डी बाहर दिखने पर तुरंत 108 कॉल करें।',
    ],
    doNot: [
      'Do NOT try to pull, straighten, or massage a suspected broken bone.',
      'Do NOT move someone with suspected neck/back injury unless in immediate danger.',
    ],
    redFlags: [
      'Bone protruding through skin, pale/numb/cold limb below injury, or suspected spine/neck trauma.',
    ],
  },
  {
    id: 'head-injury',
    category: 'trauma',
    severity: 'urgent',
    title: 'Head Injury / Concussion',
    titleAs: 'মূৰত আঘাত পোৱা',
    titleHi: 'सिर में चोट लगना',
    shortSummary: 'Keep still, apply gentle cold pack, watch carefully for drowsiness or vomiting.',
    callImmediately: false,
    recommendedNumber: '108',
    keywords: [
      'head injury', 'hit head', 'concussion', 'bump on head', 'bleeding head',
      'মূৰত আঘাত', 'মূৰত দুখ',
      'सिर में चोट', 'सर फट गया',
    ],
    steps: [
      'Help the person sit or lie quietly. If neck/spine injury is possible, keep head and neck completely still.',
      'If bleeding gently, press softly around the wound with a clean cloth (avoid hard pressure if skull feels soft/dented).',
      'Apply a wrapped cold compress gently to bumps.',
      'Call 108/112 IMMEDIATELY for loss of consciousness, repeated vomiting, confusion, unequal pupils, or fluid from ears/nose.',
    ],
    stepsAs: [
      'ৰোগীজনক শান্তকৈ বহাই বা শোৱাই দিয়ক। ডিঙি লৰচৰ নকৰিব।',
      'তেজ ওলালে পৰিষ্কাৰ কাপোৰেৰে লাহেকৈ হেঁচি ধৰক।',
      'অচেতনতা, বমি, কাণ/নাকেৰে তেজ বা পানী ওলালে লগে লগে ১০৮ ত ফোন কৰক।',
    ],
    stepsHi: [
      'व्यक्ति को शांत लिटाएं या बैठाएं; गर्दन को स्थिर रखें।',
      'खून बह रहा हो तो साफ कपड़े से हल्का दबाव दें।',
      'बेहोशी, बार-बार उल्टी, भ्रम या कान/नाक से खून आने पर तुरंत 108 कॉल करें।',
    ],
    doNot: [
      'Do NOT shake or move someone who fell heavily onto their head/neck.',
      'Do NOT leave someone with a head hit alone for the next 24 hours.',
    ],
    redFlags: [
      'Repeated vomiting, worsening headache, extreme drowsiness, seizures, or blood/clear fluid from nose/ears.',
    ],
  },
];

export function matchEmergencyProtocols(query: string): FirstAidProtocol[] {
  const clean = String(query || '').toLowerCase().trim();
  if (clean.length < 3) return [];

  const scored: Array<{ protocol: FirstAidProtocol; score: number }> = [];

  for (const protocol of FIRST_AID_PROTOCOLS) {
    let score = 0;
    for (const kw of protocol.keywords) {
      const k = kw.toLowerCase();
      if (clean.includes(k)) {
        score += k.includes(' ') ? 5 : 3;
      }
    }
    if (clean.includes(protocol.title.toLowerCase())) score += 6;
    if (protocol.titleAs && clean.includes(protocol.titleAs.toLowerCase())) score += 6;
    if (protocol.titleHi && clean.includes(protocol.titleHi.toLowerCase())) score += 6;

    if (score > 0) {
      scored.push({ protocol, score });
    }
  }

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      (a.protocol.severity === 'critical' ? -1 : 1) - (b.protocol.severity === 'critical' ? -1 : 1)
  );
  return scored.map((s) => s.protocol);
}

// High-precision detector for urgent medical/panic messages inside ChatView
export function detectUrgentChatProtocol(text: string): FirstAidProtocol | null {
  const clean = String(text || '').toLowerCase().trim();
  if (clean.length < 3) return null;
  // Avoid false triggers on purely educational/historical questions unless clearly asking for emergency help
  const looksEducational = /^(who|when|history of|write a story|write an essay|poem about|movie about|define)\b/i.test(clean);
  if (looksEducational) return null;

  const urgentHits = matchEmergencyProtocols(clean);
  if (urgentHits.length === 0) return null;
  return urgentHits[0];
}

export function buildSosMessageText(
  userName: string,
  relation: string,
  locationUrl?: string,
  selectedIssue?: string
): string {
  const parts = [
    `EMERGENCY HELP NEEDED — ${userName}${relation ? ` (${relation})` : ''}.`,
    selectedIssue ? `Issue: ${selectedIssue}.` : 'I need urgent medical/emergency assistance right now.',
  ];
  if (locationUrl) {
    parts.push(`My live location: ${locationUrl}`);
  }
  parts.push('Please call me back or send help immediately.');
  return parts.join(' ');
}
