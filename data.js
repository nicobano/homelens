// ==========================================================================
// data.js: every piece of text and every sample household lives here.
// SAMPLE DATA ONLY. No real people, no real networks, no real traffic.
// The "explanations" are written in advance to simulate an AI explanation.
// Fix steps: "basis" on each step says which public NCSC page it was compared with
// (APP.adviceSources). "own" means the page does not say it in those words.
// The author must still open both pages and confirm the comparison.
// Draft wording: this repository holds no record of a user test of the
// explanations and check questions (issue I-19).
// ==========================================================================
const APP = {
  serviceName: "HomeLens",
  orgName: "Brightline Broadband",   // fictional organisation
  refPrefix: "HL",
  version: "2.2",                     // shown in the footer (F-26)
  orgByline: "by Brightline Broadband",
  sampleBadge: "Sample data",

  // Entry (index.html)
  startTitle: "Find and fix an unsafe device on your Wi-Fi",
  startIntro: "HomeLens never looks at what people browse.",
  alertLabel: "Sample",
  alertFrom: "From Brightline Broadband",
  alertText: "\u201cSomething on your home Wi-Fi is behaving in an unusual way and may be unsafe. HomeLens shows which device it is and how to fix it.\u201d",
  // A fake alert is an easy trick, so the page says how to tell (threat model, portfolio Table 11)
  realMessageTitle: "Is a message like this real?",
  realMessageText: "Brightline never asks for a password, a code or a payment. Not sure? Call the number on your bill, or ask the person who pays it.",
  sampleNotice: "Sample data: nothing on your own network is scanned.",
  householdQuestion: "Which sample household do you want to check?",
  startButton: "Check this network",
  errorChooseHousehold: "Choose a household to check",
  sampleNoticeLink: "How HomeLens uses data",
  noHouseholds: "No sample households are set up.",
  resetNotice: "All saved answers were deleted.",
  dismiss: "Dismiss",
  storageNotice: "This browser is not saving your progress. You can still finish the check, but your device list will not remember it.",
  noscript: "HomeLens needs JavaScript to run the sample check. Turn on JavaScript, or open it in another browser. Nothing on your network is affected.",

  // "About this demo" scope panel (F-20)
  aboutDemoTitle: "About this demo: what is real and what is simulated",
  scopeTitles: {
    simulated: "Simulated (labelled on screen)",
    operational: "Works for real (operational)",
    outOfScope: "Out of scope (not built)"
  },
  scope: {
    simulated: [
      "The household network and its devices (sample data)",
      "The check of the network, its progress and timing",
      "The traffic log (\u201cWhat HomeLens saw\u201d) and how unusual activity is found",
      "The AI explanation: written in advance, no AI runs",
      "The risk level: a fixed rule over the sample findings",
      "The message from Brightline and the re-check after a fix",
      "A failed check (only when you ask for it in Demo controls)"
    ],
    operational: [
      "Choosing a sample household, with error messages",
      "The check progress, cancel, and retry after a failure",
      "The device list, sorted so devices needing attention come first, highest risk at the top",
      "The \u201cCheck your understanding\u201d question",
      "The fix checklist, what you did, and the optional device name",
      "Who can help when you cannot do a step, and a message to copy",
      "A record of what is done and what is left",
      "Saving sample results in this browser only, and resetting the demo",
      "The privacy page and the in-browser tests"
    ],
    outOfScope: [
      "Capturing real traffic or inspecting real packets",
      "Connecting to your router or changing its settings",
      "A live AI model or chatbot",
      "Blocking devices automatically",
      "Accounts, log-in or sync",
      "Real reminders or notifications",
      "Showing what any person browses"
    ]
  },
  howItWorksTitle: "How it works",
  howItWorks: [
    { label: "Find", text: "See which devices need attention" },
    { label: "Check", text: "Understand what happened, in plain English" },
    { label: "Act", text: "Follow a short checklist" },
    { label: "Confirm", text: "Get a record you can read out" }
  ],

  // Demo controls and the simulated check (F-02, F-03)
  demoControlsTitle: "Demo controls",
  simulateErrorLabel: "Make the next check fail",
  simulateErrorHint: "Shows what happens when the check cannot finish.",
  simulateErrorOff: "Simulated error turned off",
  scanTitle: "Checking {household}",
  scanBadge: "Simulated check",
  scanStages: [
    "Finding devices on the sample network",
    "Reading the sample traffic log",
    "Comparing each device with its usual behaviour",
    "Preparing plain-English explanations"
  ],
  scanStepText: "Step {n} of {total}: {text}",
  scanFound: "Found {n} devices.",
  scanStepMs: 1000,   // long enough to read, and for a screen reader to say (I-76)
  recheckMs: 1200,
  scanCancel: "Cancel check",
  scanErrorTitle: "The check could not finish",
  scanErrorText: "This is a simulated error to show what happens. Nothing was changed.",
  scanRetry: "Try again",
  scanChooseOther: "Choose another household",

  // Find (network.html)
  attentionTitle: "Needs attention",
  attentionCount: { one: "1 of {total} devices needs attention", many: "{n} of {total} devices need attention" },
  dealtWithTitle: "What you did",
  expectedCount: "{n} marked as expected: not counted as fixed.",
  normalTitle: "Looks normal",
  allClearTitle: "Everything looks normal",
  allClearText: "HomeLens did not see anything unusual from these devices in the sample check.",
  allResolvedTitle: "Every step is done in {household}",
  allAnsweredTitle: "You have answered for every flagged device in {household}",
  allAnsweredText: "You marked at least one device as expected. HomeLens cannot see what you change on a device, so a risk may still be there.",
  answerAuto: "You ticked every step, so the answer below is now \u201cI've done the steps\u201d. You can change it.",
  answerDropped: "This change does not match your last answer, so that answer was removed. Choose again and save.",
  answerCleared: "\u201cI've done the steps\u201d was cleared, because a step is not ticked yet. Tick the rest, or choose another answer.",
  answerMissing: "You ticked every step. Open it to save your answer.",
  stepsTicked: "{done} of {total} steps ticked",
  allResolvedText: "You ticked every required step. HomeLens cannot see the devices, so this does not prove that they are safe. If you get another message, start a new check.",
  listTitle: { one: "{household}: 1 device needs attention", many: "{household}: {n} devices need attention" },
  carryOn: { one: "Carry on with {household}: 1 device left", many: "Carry on with {household}: {n} devices left" },
  scanTime: "Checked {time} today \u00b7 simulated check of sample data",
  scanTimeEarlier: "Checked on {date} at {time} \u00b7 simulated check of sample data",
  checkAgain: "Check again",
  checkAnother: "Check another household",
  cardCta: "See what happened",
  cardCtaDone: "See details",
  riskWas: "Risk at the check: {risk}",
  riskRulesTitle: "What the risk levels mean",
  // The rule is riskFromAnomalies() in app.js; this is the same rule in words.
  riskRules: [
    { level: "High", text: "An open way in from the internet and log-in attempts from strangers." },
    { level: "Medium", text: "A password the device came with, or an unusual upload." },
    { level: "Low", text: "Anything else unusual, such as old software or many repeated connections." }
  ],

  // Check (device.html)
  seenTitle: "What HomeLens saw",
  seenSummary: "{n} unusual things seen. Likely risk: {risk}.",
  seenBefore: "This is what HomeLens saw before you did the steps.",
  seenCaption: "Unusual activity for {name}, compared with what is usual",
  seenColumns: { when: "When", what: "What happened", usual: "Usual for this device" },
  routerName: "Shown on your router as",
  // Labels for each kind of unusual activity. weight is used by the risk rule.
  anomalyTypes: {
    "unusual-upload":        { label: "Unusual upload", weight: "medium" },
    "new-destination":       { label: "Unfamiliar server", weight: "low" },
    "default-password":      { label: "Default password", weight: "medium" },
    "excessive-connections": { label: "Many repeated connections", weight: "low" },
    "outdated-software":     { label: "Old software", weight: "low" },
    "open-port":             { label: "Open door to the internet", weight: "high-if-combined" },
    "login-attempts":        { label: "Log-in attempts from strangers", weight: "high-if-combined" }
  },
  explanationTitle: "Explanation",
  explanationLabel: "Simulated AI: written in advance for this sample",
  aiDisclosure: "No AI ran. A real AI could be wrong, so the steps come from public security advice, which still needs an expert's check.",
  likelyRisk: "Likely risk:",
  riskTag: "{risk} risk",
  inShort: "In short:",               // the first line, for a reader who stops there (I-121)
  whatHappened: "What happened",
  whyItMatters: "Why it matters",
  whatElse: "What else it could be",
  fixButton: "See how to fix it",
  seeAnswer: "See your answer and what to do next",
  changeAnswer: "Change what I did",
  recordedReference: "Reference",
  backToDevices: "Back to all devices",
  looksNormalTitle: "{name} looks normal",
  looksNormalText: "HomeLens did not see anything unusual from this device in the sample check. There is nothing to fix.",
  looksNormalBack: "Back to {household}",

  // Teach-back (F-08). The question per device is in HOUSEHOLDS.
  teachBackTitle: "Check your understanding (optional)",
  teachBackIntro: "One quick question. You can skip it.",
  finishedNote: "You have answered for this device ({answer}). Below is what HomeLens saw before that.",
  teachBackIntroDone: "One quick question about what happened. It does not change what you did.",
  teachBackButton: "Check my answer",
  teachBackRight: "Correct:",
  teachBackWrong: "Not quite.",
  teachBackReread: "Read the explanation again",
  errorChooseAnswer: "Choose an answer",
  teachBackDone: "You answered the check question correctly {when}.",
  teachBackFirstTry: "first time",
  teachBackAfter: "after {n} tries",

  glossaryTitle: "Words we use",
  glossary: [
    { term: "Server", def: "a computer on the internet that devices send data to." },
    { term: "Software update", def: "a new version of the program inside a device. It often fixes security holes." },
    { term: "Default password", def: "the password a device came with. Many are published online." },
    { term: "UPnP", def: "a router feature that lets devices open doors to the internet by themselves." },
    { term: "Remote access", def: "using a device from outside your home, for example from a phone app." }
  ],

  // Act (fix.html)
  causeLine: "HomeLens found: {cause}",
  stepsQuestion: "Steps to make this device safer",
  stepsHint: "Tick each step when it is done.",
  stepsSaved: "Ticks are kept in this browser. Save your answer to finish.",
  stepsProgress: "{done} of {total} required steps ticked",
  stepLabel: "Step {n}",
  howTo: "How to do step {n}",
  draftKept: "Your last answer is here, but it is not saved yet. Press \"Save my answer\".",
  extraStepsTitle: "Also worth doing (optional)",
  // Folds that a phone gets in place of separate sections (v2.0)
  helpFold: "Help and words we use",
  moreFold: "Where these steps come from, tips and name (optional)",
  demoFold: "About this demo",
  outcomeQuestion: "How did it go?",
  outcomes: [
    { value: "fixed",    label: "I've done the steps" },
    { value: "blocked",  label: "I can't do one of the steps", hint: "For example, someone else has the app. We ask which step, and why.",
      hintOneStep: "For example, someone else has to do it. We ask why." },
    { value: "later",    label: "I'll do it later" },
    { value: "expected", label: "I expected this: I know why it happened", hint: "Only if you, or someone you live with, caused it." }
  ],
  // Asked only after "I can't do one of the steps". next: what to do. ask: words to pass on.
  blockedStepQuestion: "Which step can you not do?",
  blockedQuestion: "What is stopping you?",
  blockedQuestionStep: "What is stopping you doing step {n}?",
  // {our} and {my} are the device, {step} is the one step chosen. onRouter replaces next and ask for a step on the router.
  blockedReasons: [
    { value: "person", label: "Someone else has the app or the password", labelOnRouter: "Someone else looks after the router, such as a landlord",
      labelOnDevice: "Someone else looks after this device",   // the step is in the device's own menu: no app, no password (I-127)
      onDevice: { to: "the person who looks after this device", next: "Send the message below to the person who looks after the device. They need to be near it." },
      next: "Send the message below to the person who has the app or the password. They may need to be near the device.",
      to: "the person who has the app or the password",
      ask: "The HomeLens check from Brightline Broadband says {our} may be unsafe. Could you please {step}? Tell me when it is done, so I can tick it.",
      askMany: "The HomeLens check from Brightline Broadband says {our} may be unsafe. Could you please do these things?\n{list}\nTell me when they are done, so I can tick them.",
      onRouter: { to: "whoever looks after the router", next: "Send the message below to whoever looks after the router, such as a landlord. They need the router's password to do this." } },
    { value: "router", label: "I can't sign in to the router",
      next: "Ask Brightline, your broadband provider. Call the number on your bill and read them the message below. If someone else pays the bill, such as a landlord, ask that person first.",
      to: "Brightline support",
      ask: "HomeLens found a problem with {my}. I need to {step}, but I cannot sign in. Can you help?" },
    { value: "setting", label: "I can't find the setting, or it does not exist",
      title: "Not fixed yet: {name}, a setting you could not find",
      next: "Look for the model name on the device, then send the maker the question below or search its help pages. If the maker says the device cannot do this, ask if it is still safe to use, or plan to replace it.",
      to: "the maker's support team",
      ask: "I need to {step}, but I cannot find the setting. Where is it? The device shows up on my Wi-Fi as {tech}.",
      onRouter: {
        title: "Not fixed yet: {name}, a router setting you could not find",
        next: "Ask Brightline, your broadband provider, because the setting is on the router, not on the device. The number is on your bill.",
        to: "Brightline support",
        ask: "I need to {step}, but I cannot find the setting. Where is it on my router?" } }
  ],
  blockedMeanwhile: "If you can do without the device, keep it switched off and turn it on only to do the steps.",
  // The other steps that the first message does not cover, and a second message for whoever can do them (I-97)
  alsoQuestion: "Is there another step you can't do?",
  alsoHint: "Leave this empty if you can do the rest yourself.",
  alsoTitle: "A second message, for {who}",
  alsoWho: { app: "whoever has the device's app", router: "whoever looks after the router" },
  alsoNext: { app: "If you have the app but cannot find the setting, ask the device's maker.", router: "If that is you but you cannot sign in, read it to Brightline." },
  // Shown only when the other steps do not need the same app or login
  blockedOthers: { one: "This step is separate, so you may be able to do it yourself: {list}.", many: "These steps are separate, so you may be able to do them yourself: {list}." },
  // The person with the app or the login can do the other steps too, so the message lists them too
  blockedSameHelp: "The message also lists the other steps that need the same person.",
  askTo: "To {to}:",                 // the first line of every message (I-115)
  copyButton: "Copy the message",
  copyDone: "Copied, not sent. Paste it into a message to the person who can help.",
  // Nothing is sent or tracked: only the user knows if the other person has answered (I-116)
  answeredQuestion: "Has the person answered?",
  answeredNext: "If a step is done, go back to the steps and tick it.",
  answeredCard: "Has the person answered? Open the steps to tick what is done.",
  copyRecordDone: "Copied. You can paste it into a message.",
  copyFailed: "This browser does not allow copying here. The message is selected, so you can copy it yourself.",
  copyRecordFailed: "This browser does not allow copying here. The record is selected, so you can copy it yourself.",
  askTitle: "Message you can send or read out",
  errorChooseStep: "Choose the step you cannot do",
  errorChooseReason: "Choose what is stopping you",
  errorNothingLeft: "You ticked every step, so nothing is left to do. Choose \u201cI've done the steps\u201d, or untick the step that is not done",
  nameFold: "Give this device a name (optional)",
  nameLabel: "A name you recognise",
  nameHint: "Up to 30 letters, numbers, spaces, hyphens or apostrophes. Not a person's name.",
  adviceTitle: "Where these steps come from",
  adviceText: "The numbered steps were written from public advice by the UK National Cyber Security Centre (NCSC). No security expert has checked them, and HomeLens is not connected to the NCSC.",
  adviceNewTab: "(opens in a new tab)",
  // Pages used for the steps. Links only: nothing is loaded from them.
  adviceSources: {
    home: { label: "NCSC: Smart devices, using them safely in your home", url: "https://www.ncsc.gov.uk/guidance/smart-devices-in-the-home" },
    camera: { label: "NCSC: Smart security cameras, using them safely in your home", url: "https://www.ncsc.gov.uk/guidance/smart-security-cameras-using-them-safely-in-your-home" }
  },
  saveButton: "Save my answer",
  errorChooseOutcome: "Choose how it went",
  errorStepsMissing: { one: "Tick step {list} if you have done it, or choose “I can't do one of the steps”", many: "Tick steps {list} if you have done them, or choose “I can't do one of the steps”" },
  errorNameCharacters: "Device name cannot include: {bad}",
  errorNameHidden: "Device name has a hidden character. Type the name instead of pasting it",
  errorNameLength: "Device name has {n} characters. Use 30 or fewer",
  errorSummaryTitle: "There is a problem",

  // Confirm (done.html)
  doneTitles: {
    fixed: "Steps done: {name}",
    fixedAll: "{name} done. No required step is left in {household}.",
    fixedOneOpen: "{name} done. {open} still needs attention.",
    fixedManyOpen: "{name} done. {n} devices still need attention.",
    expected: "{name} marked as expected",
    later: "Not fixed yet: {name}",
    blocked: "Not fixed yet: {name} needs someone's help"
  },
  recheck: {
    fixed: "Simulated re-check: no new unusual activity. This does not prove that the device is safe.",
    expected: "You know why this happened, and you ticked every step. HomeLens cannot see the device, so this records what you told us.",
    expectedLow: "You know why this happened, but {left}. This is a Low risk, so it leaves your \"Needs attention\" list. Finishing is still a good idea.",
    expectedRisk: "You know why this happened, but {left}. This is a {risk} risk, so the device stays under \"Needs attention\" until every step is ticked.",
    later: "The device stays under \"Needs attention\". HomeLens does not send reminders. Set one on your phone if it helps."
  },
  stepsNotDone: { one: "1 step is not done", many: "{n} steps are not done" },
  referenceLabel: "Reference, for your own notes:",
  recheckRunning: "Re-checking {name} (simulated)\u2026",
  recheckError: "Re-check could not finish (simulated). What you did is saved.",
  recheckAgain: "Re-check again",
  nothingLeft: "No required step is left.",
  householdProgress: "Steps done on {fixed} of {total} devices in {household}",
  // Under the heading of an answer that leaves this device open, so the others are named too (I-114)
  alsoOpen: { one: "{name} also needs attention.", many: "{n} other devices also need attention." },
  backToSteps: "Go back to the steps",
  nextTitle: "What happens next",
  backToMyDevices: "Back to my devices",
  nextDevice: "Next device: {name}",
  waitingDevice: "Still waiting for someone's help: {name}",
  // Nothing is sent, so the customer reads this out and the adviser needs no lookup
  // One record for the whole home, so the last page answers for every device and not only for the last one (I-85)
  recordTitle: "Your record: {household}",
  recordIntro: "Nothing is sent to Brightline. If you call, read this out, because the adviser cannot see it.",
  recordLine: "{device}{ref}. {cause} {steps}",
  causeWas: "What was wrong: {cause}",
  causeIs: "What is wrong: {cause}",
  recordRef: " (reference {ref})",
  recordFirst: "HomeLens record for {household}.",
  recordCopy: "Copy the record",
  recordShared: "Anyone who uses this browser can open this record.",
  recordDelete: "Delete all saved answers",
  callDone: "Done: {list}.",
  callLeft: "Not done: {list}.",
  nextSteps: {
    fixed: [
      "The record shows what you ticked, not that the device is safe.",
      "Open HomeLens again if you get another message, or when a new device joins your Wi-Fi."
    ],
    expected: [
      "The record shows what you ticked, not that the device is safe.",
      "The steps still make the device safer, so do them when you can."
    ],
    expectedDone: [
      "The record shows what you ticked, not that the device is safe.",
      "If it happens again and nobody at home did it, contact your provider: the steps are already done."
    ],
    later: [
      "Come back to this page or your device list when you are near the device.",
      "If a step turns out to be impossible, choose \u201cI can't do one of the steps\u201d to see who can help."
    ],
    blocked: [
      "When the step is done, come back and tick it. If someone else does it for you, ask them to tell you.",
      "If you call about it, read out the message first, then your record."
    ]
  },

  // Status tags (text, never colour alone)
  status: {
    attention: "Needs attention",
    fixed: "Steps done",
    expected: "Expected",
    expectedOpen: "Expected, steps left",
    expectedDone: "Expected, steps done",
    later: "Not fixed yet",
    blocked: "Needs help",
    ok: "Looks normal"
  },

  helpTitle: "Need help?",
  helpText: "Brightline Broadband is fictional, so there is no real number to call. A real service would show the number on your bill here too.",

  // Not found (F-17)
  notFoundTitle: "We could not find that {what}",
  notFoundText: "The link may be out of date.",
  startNewCheck: "Start a new check"
};

// A device is "ok" or "attention". Only "attention" devices have details.
const HOUSEHOLDS = [
  {
    id: "h1",
    name: "Flat share",
    summary: "Four people, nine devices. Got this alert",
    devices: [
      {
        id: "cam1", name: "Hallway camera", techName: "IPCam-3A1F", type: "Camera", room: "Hallway",
        state: "attention", risk: "Medium",
        cause: "the password it came with, which could let a stranger in.",
        seen: [
          { time: "Last night, 03:12", type: "unusual-upload", what: "Sent 2.1 GB, about 50 times more than on a normal day, to a server it has not used before", usual: "About 40 MB a day" },
          { time: "Last night, 03:12", type: "new-destination", what: "Contacted a computer in another country that it has not used before", usual: "Only the camera maker's own online service" },
          { time: "Since set-up", type: "default-password", what: "Still uses the password it came with", usual: "A password you chose" }
        ],
        explanation: {
          short: "your hallway camera still uses the password it came with, so a stranger could get in.",
          what: "Last night it sent much more data than usual. The data went to a server it had never contacted before.",
          why: "Strangers can take over a camera like this. They could watch the video, or use the camera to attack other networks.",
          other: "It could be a cloud backup that you turned on. Even then, change the password."
        },
        // Draft wording: no user test on record here (I-19)
        teachBack: {
          question: "What is the main problem with the hallway camera?",
          options: [
            { value: "a", label: "It still uses the password it came with, so a stranger could get in" },
            { value: "b", label: "A flatmate opened the camera too often" },
            { value: "c", label: "The camera is broken, so it sends too much data" }
          ],
          answer: "a",
          why: "Changing the password it came with is the most important step.",
          hint: "Look at \u2018In short\u2019 at the top of the explanation."
        },
        steps: [
          { id: "s1", how: "Open the camera's app and look for Settings, then Account, Security or Password. Use three random words that you have not used before.", text: "Change the camera's password in its app", short: "change the camera's password in its app", required: true, basis: "camera" },
          { id: "s2", how: "In the app, look for Device settings, then Software or Firmware update. Turn on automatic updates if you can. The camera may restart.", text: "Install any software update the camera app offers", short: "install the latest update in the camera app", required: true, basis: "camera" },
          { id: "s5", text: "If you think someone else controls the camera, reset it first with the maker's instructions. Then do steps 1 and 2", required: false, basis: "home" },
          { id: "s3", text: "Turn off remote viewing if nobody uses it. This may also stop movement alerts", required: false, basis: "camera" },
          { id: "s4", text: "Turn the camera off and on again after you change its password. This clears some infections, but only a new password keeps strangers out", required: false, basis: "own" }
        ]
      },
      {
        id: "tv1", name: "Living room TV", techName: "SMART-TV-55X", type: "Smart TV", room: "Living room",
        state: "attention", risk: "Low",
        cause: "old software, which can have known security holes.",
        seen: [
          { time: "All day", type: "excessive-connections", what: "Contacted an unknown server 340 times", usual: "Under 20 times a day" },
          { time: "Last update", type: "outdated-software", what: "Software is 14 months old", usual: "Updated every few months" }
        ],
        explanation: {
          short: "the software on your living room TV is old, so it can have known security holes.",
          what: "The TV has not been updated for over a year. It is also contacting one server many more times than usual.",
          why: "Updates close security holes. The extra contact can mean that an app on the TV is misbehaving.",
          other: "Many TVs contact advertising servers often, so the contact may be harmless. The old software is still worth fixing."
        },
        // Draft wording: no user test on record here (I-19)
        teachBack: {
          question: "Why is the living room TV worth fixing?",
          options: [
            { value: "a", label: "The TV is broken and needs replacing" },
            { value: "b", label: "Its old software can have known security holes" },
            { value: "c", label: "Someone is using it late at night" }
          ],
          answer: "b",
          why: "Installing the latest software closes known security holes.",
          hint: "Look at \u2018In short\u2019 at the top of the explanation."
        },
        steps: [
          { id: "s1", how: "On the TV, open Settings, then Support, About or Software update. Leave the TV on until it finishes.", text: "Install the latest software from the TV's settings menu", short: "install the latest software from the TV's settings menu", onDevice: true, required: true, basis: "home" },
          { id: "s2", text: "Turn on automatic updates if the TV offers them", required: false, basis: "home" }
        ]
      },
      { id: "lap1", name: "Laptop", techName: "LAPTOP-7K2", type: "Laptop", room: "Bedroom 1", state: "ok" },
      { id: "ph1",  name: "Phone 1", techName: "PHONE-A13", type: "Phone", room: "Mobile", state: "ok" },
      { id: "ph2",  name: "Phone 2", techName: "PHONE-B55", type: "Phone", room: "Mobile", state: "ok" },
      { id: "con1", name: "Games console", techName: "CONSOLE-5", type: "Console", room: "Living room", state: "ok" },
      { id: "spk1", name: "Kitchen speaker", techName: "SPEAKER-MINI", type: "Speaker", room: "Kitchen", state: "ok" },
      { id: "plg1", name: "Smart plug", techName: "PLUG-01", type: "Smart plug", room: "Bedroom 2", state: "ok" },
      { id: "prn1", name: "Printer", techName: "PRINTER-HP", type: "Printer", room: "Hallway", state: "ok" }
    ]
  },
  {
    id: "h2",
    name: "Family home",
    summary: "Two adults, two children, twelve devices. Got this alert",
    devices: [
      {
        id: "spk2", name: "Kitchen speaker", techName: "ECHO-4F2", type: "Speaker", room: "Kitchen",
        state: "attention", risk: "High",
        cause: "an open way in from the internet, and log-in attempts from strangers.",
        seen: [
          { time: "Since Tuesday", type: "open-port", what: "Let computers on the internet reach it through your router (port 8080)", usual: "Not reachable from the internet" },
          { time: "Last 24 hours", type: "login-attempts", what: "38 log-in attempts from unknown places", usual: "None" }
        ],
        explanation: {
          short: "your kitchen speaker opened a way in from the internet, and strangers have tried to log in.",
          what: "The speaker asked your router to open that way in. In the last 24 hours, strangers tried to log in 38 times.",
          why: "Anyone on the internet can try to reach the speaker. So many attempts suggest that someone is guessing the password.",
          other: "Some apps open a way in so that you can use the speaker when you are out. If nobody needs that, close it."
        },
        // Draft wording: no user test on record here (I-19)
        teachBack: {
          question: "What has the kitchen speaker done?",
          options: [
            { value: "a", label: "Recorded conversations in the kitchen" },
            { value: "b", label: "Installed a fake update" },
            { value: "c", label: "Opened a way in from the internet, and strangers tried to log in" }
          ],
          answer: "c",
          why: "Closing the way in and changing the password stops strangers getting in.",
          hint: "Look at \u2018In short\u2019 at the top of the explanation."
        },
        steps: [
          { id: "s1", how: "In the speaker's app, look for Settings, then Remote access or Use away from home. Turn it off.", text: "Turn off remote access in the speaker's app", short: "turn off remote access in the speaker's app", required: true, basis: "home" },
          { id: "s2", how: "The address and the login of the router's settings are often on a sticker on the router. Look for Advanced, then UPnP. Not sure? Ask the person who looks after the router, or your provider. If an online game stops working, UPnP may be the reason.", text: "Turn off UPnP in your router's settings. UPnP lets devices open your network to the internet", short: "turn off UPnP in the router's settings", ask: "turn off UPnP in the router's settings (it lets devices open the network to the internet)", router: true, required: true, basis: "camera" },
          { id: "s3", how: "In the speaker's app, look for Account, then Security. 2-step verification sends a code to your phone when you log in.", text: "Change the speaker account password. Turn on 2-step verification if it is offered", short: "change the speaker account password, with 2-step verification if it is offered", required: true, basis: "home" },
          { id: "s4", text: "Turn off port forwarding in your router's settings too, unless you need it. Some games, media servers and other devices may stop working", required: false, basis: "camera" }
        ]
      },
      {
        id: "plg2", name: "Bedroom plug", techName: "ESP_9C21", type: "Smart plug", room: "Child's bedroom",
        state: "attention", risk: "Medium",
        cause: "the password it came with, and old software.",
        seen: [
          { time: "Since set-up", type: "default-password", what: "Still uses the password it came with", usual: "A password you chose" },
          { time: "Last update", type: "outdated-software", what: "Software from 2021", usual: "Recent updates" }
        ],
        explanation: {
          short: "your bedroom plug still uses the password it came with, and its software is old.",
          what: "Nobody has changed the password since set-up. The software is from 2021.",
          why: "Passwords like this are often published online. A stranger could switch the plug, or use it as a way into your network.",
          other: "It may already have the newest software: check in its app. If the maker no longer sends updates, consider replacing the plug."
        },
        // Draft wording: no user test on record here (I-19)
        teachBack: {
          question: "Why is the bedroom plug a risk?",
          options: [
            { value: "a", label: "It uses the password it came with and has had no updates since 2021" },
            { value: "b", label: "A stranger has already switched it on and off" },
            { value: "c", label: "This brand is not safe to use in the UK" }
          ],
          answer: "a",
          why: "Default passwords are often published online, and old software is not fixed.",
          hint: "Look at \u2018In short\u2019 at the top of the explanation."
        },
        steps: [
          { id: "s1", how: "Open the plug's app and look for Settings, then Account, Security or Password. Use three random words that you have not used before.", text: "Change the plug's password in its app", short: "change the plug's password in its app", required: true, basis: "home" },
          { id: "s2", how: "In the app, choose the plug, then look for Software or Firmware update.", text: "Check for a software update in the app, and install it if there is one", short: "install the latest software on the plug", required: true, basis: "home" },
          { id: "s3", text: "If the maker no longer updates it, plan to replace the plug", required: false, basis: "own" }
        ]
      },
      { id: "tv2",  name: "Living room TV", techName: "TV-OLED", type: "Smart TV", room: "Living room", state: "ok" },
      { id: "tab1", name: "Children's tablet", techName: "TABLET-K", type: "Tablet", room: "Mobile", state: "ok" },
      { id: "ph3",  name: "Phone (parent 1)", techName: "PHONE-P1", type: "Phone", room: "Mobile", state: "ok" },
      { id: "ph4",  name: "Phone (parent 2)", techName: "PHONE-P2", type: "Phone", room: "Mobile", state: "ok" },
      { id: "lap2", name: "Work laptop", techName: "WORK-LT", type: "Laptop", room: "Study", state: "ok" },
      { id: "con2", name: "Games console", techName: "CONSOLE-S", type: "Console", room: "Living room", state: "ok" },
      { id: "door1", name: "Video doorbell", techName: "DOORBELL-2", type: "Doorbell", room: "Front door", state: "ok" },
      { id: "thm1", name: "Thermostat", techName: "THERMO-3", type: "Thermostat", room: "Hallway", state: "ok" },
      { id: "wat1", name: "Smart watch", techName: "WATCH-6", type: "Watch", room: "Mobile", state: "ok" },
      { id: "bulb1", name: "Smart bulbs", techName: "BULB-HUB", type: "Lights", room: "Several rooms", state: "ok" }
    ]
  },
  {
    id: "h3",
    name: "Retired couple",
    summary: "Two people, six devices. A quiet network, to compare",
    devices: [
      { id: "tab2", name: "Tablet", techName: "TABLET-10", type: "Tablet", room: "Living room", state: "ok" },
      { id: "ph5",  name: "Phone (1)", techName: "PHONE-R1", type: "Phone", room: "Mobile", state: "ok" },
      { id: "ph6",  name: "Phone (2)", techName: "PHONE-R2", type: "Phone", room: "Mobile", state: "ok" },
      { id: "tv3",  name: "TV", techName: "TV-43", type: "Smart TV", room: "Living room", state: "ok" },
      { id: "spk3", name: "Radio speaker", techName: "SPEAKER-R", type: "Speaker", room: "Kitchen", state: "ok" },
      { id: "prn2", name: "Printer", techName: "PRINTER-E", type: "Printer", room: "Study", state: "ok" }
    ]
  }
];
