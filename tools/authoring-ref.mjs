// Learner visible company content. Published as written.
export const company = {
  legal: 'Hearthwell Home & Living Limited', rc: 'RC 3519047', founded: '2021, Ikeja, Lagos',
  address: 'Unit 6, Oba Akran Industrial Close, Ikeja, Lagos', phone: '01 888 0142', whatsapp: '0700 000 4421',
  email: 'orders@hearthwellhome.ng', web: 'hearthwellhome.ng', hours: 'Monday to Saturday, 8:00 am to 6:00 pm'
};

export const people = [
  ['Tunde Kora', 'Managing Director and cofounder', 'TK'], ['Bola Kora', 'Director, Merchandising and cofounder', 'BK'],
  ['Ngozi Eze', 'Operations Manager', 'NE'], ['Femi Adeyemi', 'Finance Officer', 'FA'], ['Chioma Obi', 'Stock Assistant', 'CO'],
  ['Ibrahim Lawal', 'Stock Assistant', 'IL'], ['Sani Bello', 'Dispatch Checker', 'SB'], ['Amaka Nwosu', 'Dispatch Checker', 'AN'],
  ['Emeka Okoro', 'Order Operations Assistant', 'EO'], ['Bisi Adeyanju', 'Order Operations Assistant', 'BA'],
  ['Ifeoma Danjuma', 'Order Operations Assistant', 'ID']
];

export const products = [
  ['HW-KIT-POT6-SS', 'Stainless pot set, 6 piece', 38500, 'pot'], ['HW-KIT-POT6-NS', 'Nonstick pot set, 6 piece', 34000, 'pot'],
  ['HW-KIT-LID4-GL', 'Glass lid set, 4 piece', 7500, 'pot'], ['HW-KIT-DIN12-CRM', 'Dinner set, 12 piece, cream', 24500, 'plates'],
  ['HW-BED-SET6-GRY-Q', 'Bedding set, 6 piece, queen, grey', 26000, 'bed'], ['HW-BED-SET6-NVY-Q', 'Bedding set, 6 piece, queen, navy', 26000, 'bed'],
  ['HW-STO-BSK3-NAT', 'Storage basket set, 3 piece, natural', 14500, 'basket'], ['HW-LGT-LMP1-BRS', 'Table lamp, brass finish', 18900, 'lamp'],
  ['HW-HOM-CND-AMB', 'Scented candle, amber', 4000, 'candle'], ['HW-HOM-CSH2-LIN', 'Cushion cover set, 2 piece, linen', 9000, 'couch']
];

export const prompts = [
  'Complete the boundary sheet. Set the authoritative source for each data item and the status of each observed practice.',
  'Build SOP HW-SOP-ORD-01 from the process blocks. Complete the step table and the outage fallback.',
  'Build dispatch sheet HW-DS-03 and complete the approval matrix and the refund route.',
  'Review the run sheets for SOP HW-SOP-ORD-01 v0.2. Log each finding, revise the document and submit it for approval.',
  'Complete the November sampling plan.',
  'Inspect the November sample and complete the error response.',
  'Complete the investigation for the leading defect category and the action register.',
  'Complete the January effectiveness review and issue the revision.'
];
export const stageNames = ['Work order', 'SOP Studio', 'Checklist and approvals', 'Usability test', 'Sampling plan', 'Inspection', 'Cause and action', 'Effectiveness'];
export const stageIcons = ['envelope', 'page', 'clipboard', 'tools', 'cardbox', 'magnifier', 'bars', 'trend'];

export const emails = {
  brief: { from: 'Ngozi Eze, Operations Manager', to: 'Order Operations Assistant', date: 'Monday 19 October 2026', subject: 'Written procedure for order handling', body: [
    'Welcome to Hearthwell. Orders reach us through the website, WhatsApp and Instagram, and Emeka, Bisi and I each handle them differently. Last month we shipped a wrong colour, two wrong addresses and one parcel on a payment screenshot.',
    'Please write the order handling procedure as an SOP I can approve, with the dispatch checklist and the approval routes it needs. Ifeoma Danjuma joins us next Monday and will run orders from your document.',
    'Everything you need is in the Reference Centre.', 'Ngozi'] },
  nov: { from: 'Ngozi Eze, Operations Manager', to: 'Order Operations Assistant', date: 'Monday 30 November 2026', subject: 'November quality check', body: ['SOP v1.0 has been in use since 3 November. Please run the November quality check under the quality control policy.', 'Ngozi'] },
  feb: { from: 'Ngozi Eze, Operations Manager', to: 'Order Operations Assistant', date: 'Monday 1 February 2027', subject: 'January follow up check', body: ['The January follow up sample is drawn under the same plan. Please review the result and issue the revision.', 'Ngozi'] }
};

export const refDocs = [
  { id: 'brief', title: 'Company brief', icon: 'house', blocks: [
    { p: 'Hearthwell Home & Living sells kitchenware, bedding, storage, lighting and home fragrance from one warehouse in Ikeja. Customers order on the website, by WhatsApp Business or by Instagram message. More than 200 orders a month. Eleven staff. The courier partner is Metroline Couriers. Waybill numbers start ML.' },
    { h: 'Scope note from the Operations Manager' },
    { p: 'The fulfilment team takes an order once we hold the customer’s own written confirmation on file, and not before. Whoever handled the chat saves it to the order folder.' },
    { p: 'We are finished when we can show the courier took the parcel and our books show the order as finished. What happens on the road is the courier’s.' },
    { p: 'Complaints and messages to customers sit with customer care. The stock team and Finance run their own procedures.' },
    { p: 'Ngozi Eze is accountable for order fulfilment. Tunde Kora approves decisions above her limits.' },
    { h: 'People' }, { people: true }] },
  { id: 'site', title: 'Company website', icon: 'cart', site: true },
  { id: 'roles', title: 'Role directory', icon: 'bank', table: { head: ['Role', 'Authority and access'], rows: [
    ['Order Operations Assistant', 'Enters orders in the order register. Checks register rows against confirmation messages. Requests approvals. Closes order records. Cannot confirm payment, change stock or approve.'],
    ['Stock Assistant', 'Stock list and picking list. Confirms stock. Picks orders. Cannot see the bank app.'],
    ['Dispatch Checker', 'Dispatch sheet and courier handover record. Runs the dispatch desk. Cannot edit the register or the stock list.'],
    ['Operations Manager', 'Accountable for order fulfilment. Decides stock shortages. Approves within the delegation. Signs outage reconciliations. Approves SOP revisions. Administers the order register.'],
    ['Finance Officer', 'Bank app and checkout report. Confirms payment. Verifies refund evidence and pays refunds.'],
    ['Managing Director', 'Approves above the Operations Manager’s limits.'],
    ['Courier', 'Rider from Metroline Couriers. Collects parcels. No access to company records and no authority to change an order.']] } },
  { id: 'rules', title: 'Operating rules', icon: 'memo', table: { head: ['Rule', 'Text'], rows: [
    ['R1', 'An order exists once the customer’s own written confirmation lists what they want and where it goes: items, quantities, delivery name, address with a landmark and a phone number. For a website order it is the order confirmation email built from the customer’s checkout entries. A phone call does not confirm or change an order.'],
    ['R2', 'The order register is typed by hand. Where it and the customer’s own writing disagree, the customer’s writing stands. Notes typed by the sales team are not the customer’s writing.'],
    ['R3', 'Money counts only when Hearthwell can see it arrive: the company bank account for transfers, the checkout system’s export for cards. A transfer belongs to an order when the amount and the order reference agree. Anything a customer sends is a claim. Nothing is picked on a claim. The Finance Officer reads the bank app at each hourly statement refresh from 8:00 am to 6:00 pm.'],
    ['R4', 'Colour and size are part of the product code. The stock team keeps one master list of codes and quantities on hand. Shelves and bay labels show where goods sit and are not a record of them.'],
    ['R5', 'A parcel holds what the picking list codes say. Goods can look alike and sit in the wrong bay, so the item’s own label decides.'],
    ['R6', 'Nobody alters what a customer ordered or pays until a person with the authority has agreed, and the record shows who, when, for which order and what changed. A customer’s request is not an approval. A substitution also needs the customer’s written agreement.'],
    ['R7', 'Nobody checks their own picking. A parcel with a wrong code, a wrong quantity, wrong delivery details or unconfirmed payment does not leave.'],
    ['R8', 'For every parcel Hearthwell must be able to prove what left, in what condition, when and with whom, and must be able to reach that person afterwards.'],
    ['R9', 'Orders with payment confirmed before 2:00 pm leave the same working day. Later orders leave the next working day. Working days are Monday to Saturday.'],
    ['R10', 'When the system is down, every order still needs one number that cannot repeat and cannot be quietly removed. The payment rules do not change. Orders taken this way reach the register within one working day of the system returning, entered by the people who normally enter orders. For an outage, the person accountable for fulfilment checks that nothing was lost or entered twice.'],
    ['R11', 'An order is finished when Hearthwell can show the courier took it. A finished record is not edited without a note.'],
    ['R12', 'Customer care handles complaints and sends every message to customers about their orders, including dispatch notices.'],
    ['R13', 'A damaged or unsealed parcel does not leave.'],
    ['R14', 'The stock team updates stock levels under its own procedure when a picking list is closed. Finance matches receipts to bank statements under its own procedure.']] } },
  { id: 'exceptions', title: 'Exception handling', icon: 'warning', table: { head: ['When this happens', 'Handle it this way'], rows: [
    ['A register row differs from what the customer wrote', 'The order waits. The row is put right from the customer’s writing by the person who types orders, who asks in the same chat for anything missing, and looks again before the order moves.'],
    ['Money cannot be seen', 'The order waits off the picking list. Finance looks again at each refresh. A receipt or screenshot changes nothing. After four working hours customer care is asked to tell the customer.'],
    ['Stock is short', 'A shortage changes what the customer paid for. Nothing moves until the person accountable for fulfilment has decided: wait, send part, substitute or cancel.'],
    ['A change is asked for and not yet approved', 'The order stays as the customer confirmed it, and waits, while the person who may agree to the change is asked.'],
    ['The picked item differs from the picking list', 'The order waits. The item goes back. The people who pick put it right by code, not by position or memory, and the parcel is checked by someone who did not pick it.'],
    ['A dispatch check fails', 'The parcel waits and the failure is written down. Money belongs to Finance, goods to the stock team and delivery details to the order assistant. The owner puts it right and the check runs again. A checker does not mend what they are checking.'],
    ['The handover record is incomplete', 'A waiting rider does not change what must be on record before a parcel leaves. Courier staff do not complete Hearthwell records.'],
    ['A parcel is damaged or unsealed', 'The parcel waits while the stock team replaces the item or reseals it, and is checked again.'],
    ['The Dispatch Checker picked the order', 'The other Dispatch Checker takes the whole check.']] } },
  { id: 'delegation', title: 'Approval delegation', icon: 'scale', table: { head: ['Decision', 'Limit', 'Approver', 'Alternate', 'Evidence'], rows: [
    ['Price reduction', 'Up to 5% of order value', 'Operations Manager', 'Managing Director', 'Order value, reduction requested, reason'],
    ['Price reduction', 'Above 5%', 'Managing Director', 'Operations Manager, Managing Director told the same day', 'Order value, reduction requested, reason'],
    ['Item substitution', 'Any', 'Operations Manager', 'Managing Director', 'Customer’s written agreement, stock list entry'],
    ['Refund', 'Up to ₦20,000', 'Operations Manager', 'Managing Director', 'Complaint log entry, payment record, return or photo evidence'],
    ['Refund', 'Above ₦20,000', 'Managing Director', 'Operations Manager, Managing Director told the same day', 'Complaint log entry, payment record, return or photo evidence'],
    ['SOP or checklist revision', 'Any', 'Operations Manager', 'Managing Director', 'Change record, test record']] },
    after: ['The Finance Officer verifies refund evidence and pays. Nobody approves a refund they prepared or pays one they approved. Where one person both verifies and pays, a person independent of them matches the money leaving the bank to the refunds recorded.'] },
  { id: 'control', title: 'Document control', icon: 'lock', table: { head: ['Item', 'Rule'], rows: [
    ['SOP ID', 'HW-SOP-ORD-01'], ['Dispatch sheet ID', 'HW-DS-03'],
    ['Versions', 'v0.1 to v0.9 are drafts. Each saved round of changes to a draft takes the next number. v1.0 is the first approved issue. A change that adds or alters a control inside the same process is minor, such as v1.1. A change to the boundary or the roles is major, such as v2.0.'],
    ['Statuses', 'Draft, in review, awaiting approval, approved, issued, superseded, archived. An author submits. Only the approver approves.'],
    ['Approver', 'Operations Manager'],
    ['Use of forms', 'Records are made on the current version of a form, as shown in the document register. A record found on a superseded form is reported to the Operations Manager the same day. Its entries are not copied or altered.']] } },
  { id: 'quality', title: 'Quality control policy', icon: 'magnifier', table: { head: ['Item', 'Rule'], rows: [
    ['Monthly check', 'The check looks at the work the team finished that month, wherever that work is recorded.'],
    ['Independence', 'Checking order records is clerical work for Order Operations Assistants. Whoever checks a record did not enter it.'],
    ['Sample', 'At least 30 orders a month, with at least 8 from each sales channel. The team can inspect no more than 50 a month.'],
    ['What passes', 'An order passes when the right goods in the right number went to the right place, on money received, on time, with proof of who took them.'],
    ['Wider check', 'A critical defect, or defects in 10% or more of a channel’s sampled orders, means every order from that channel is checked for the week in which the defect fell.'],
    ['Records', 'Each check leaves a count of what was looked at, by channel and by type, and one line for each fault found.'],
    ['Corrective action', 'An action is in place before the month supplying the follow up sample begins.'],
    ['Record closure', 'An error record closes when a follow up sample, drawn the same way, shows no repeat of that defect category.']] } },
  { id: 'grading', title: 'Grading and error types', icon: 'stop', tables: [
    { head: ['Grade', 'Meaning'], rows: [['Critical', 'Money lost or at risk'], ['High', 'The customer receives the wrong goods or cannot receive them'], ['Standard', 'Delay, or a missing record, with no customer harm yet'], ['Low', 'Wording or format']] },
    { head: ['Error type', 'Meaning'], rows: [['Missing', 'A required value or record is absent'], ['Duplicate', 'The same item is recorded or processed twice'], ['Incorrect', 'A value is recorded or used wrongly'], ['Inconsistent', 'Two records of the same fact disagree'], ['Invalid', 'A value is outside what is allowed'], ['Processing', 'Correct instruction, wrong handling'], ['Timing', 'The right action came too late or in the wrong order'], ['Authorization', 'An action taken without the approval or confirmation the rules require'], ['Hand off', 'Information or the item was lost when work passed between people']] }] },
  { id: 'records', title: 'Record dictionary', icon: 'books', table: { head: ['Record', 'What it is'], rows: [
    ['Order register', 'Shared register of orders. A typed copy of each confirmation message plus status and payment columns'],
    ['Confirmation message', 'The customer’s written confirmation, saved to the order folder'],
    ['Sales chat summary', 'A note typed by the sales team summarizing a chat. Not a customer message'],
    ['Checkout page', 'What the customer sees while ordering on the website. Not stored'],
    ['Checkout report', 'System export of website orders with payment status Paid or Unpaid'],
    ['Bank app', 'The company account. Shows credits with a narration'],
    ['Payment screenshot', 'An image a customer sends as proof of transfer'],
    ['Stock list', 'Master list of product codes with quantities on hand'],
    ['Picking list', 'Generated from the register. Lists the codes and quantities to pick'],
    ['Dispatch sheet', 'The form the Dispatch Checker completes before release'],
    ['Courier handover record', 'The record of the rider collection'],
    ['Approval record', 'The record of an approval request and its decision'],
    ['Paper order book', 'Bound book kept for outages']] } },
  { id: 'email', title: 'Order confirmation email', icon: 'envelope', mail: { from: 'orders@hearthwellhome.ng', to: 'a.okafor@gmail.com', date: 'Friday 16 October 2026, 10:12 am', subject: 'Your Hearthwell order HW-2610-0398', body: ['Dear Adaeze Okafor,', 'We have your order. Please check the details below.', '1 x Dinner set, 12 piece, cream (HW-KIT-DIN12-CRM)  ₦24,500', '2 x Scented candle, amber (HW-HOM-CND-AMB)  ₦8,000', 'Total ₦32,500. Payment: card.', 'Deliver to: Adaeze Okafor, 7 Adeniran Ogunsanya Street, Surulere, beside the pharmacy. 0803 244 9081.', 'Hearthwell Home & Living'] } },
  { id: 'register', title: 'Order register extract', icon: 'cardbox', table: { mono: true, head: ['Reference', 'Channel', 'Customer', 'Items', 'Total', 'Status', 'Payment'], rows: [
    ['HW-2610-0398', 'Website', 'Adaeze Okafor', 'DIN12-CRM x1, CND-AMB x2', '₦32,500', 'Dispatched', 'Paid'],
    ['HW-2610-0401', 'WhatsApp', 'Musa Ibrahim', 'LMP1-BRS x1', '₦18,900', 'Ready for dispatch', 'Paid'],
    ['HW-2610-0404', 'Instagram', 'Funke Alabi', 'CSH2-LIN x2', '₦18,000', 'Awaiting payment', 'Unpaid'],
    ['HW-2610-0407', 'WhatsApp', 'Chidi Nnamdi', 'BSK3-NAT x1', '₦14,500', 'Processing', 'Paid'],
    ['HW-2610-0409', 'Website', 'Yetunde Balogun', 'SET6-NVY-Q x1', '₦26,000', 'Dispatched', 'Paid']] } },
  { id: 'bank', title: 'Bank app extract', icon: 'receipt', table: { mono: true, head: ['Date and time', 'Credit', 'Narration'], rows: [
    ['Fri 16 Oct 09:41', '₦18,900', 'TRF MUSA IBRAHIM HW-2610-0401'], ['Fri 16 Oct 11:03', '₦14,500', 'TRF C NNAMDI HW-2610-0407'],
    ['Fri 16 Oct 12:27', '₦9,000', 'TRF F ALABI'], ['Fri 16 Oct 15:52', '₦38,500', 'TRF O ADEWALE HW-2610-0396']] } },
  { id: 'checkout', title: 'Checkout report extract', icon: 'card', table: { mono: true, head: ['Reference', 'Date', 'Total', 'Status'], rows: [
    ['HW-2610-0398', '16 Oct', '₦32,500', 'Paid'], ['HW-2610-0405', '16 Oct', '₦52,000', 'Unpaid'], ['HW-2610-0409', '16 Oct', '₦26,000', 'Paid']] } }
];

export const site = {
  promise: 'Order and pay before 2:00 pm for same working day dispatch in Lagos',
  nav: ['Kitchen', 'Bedding', 'Storage', 'Lighting', 'Home fragrance'],
  eyebrow: 'Free packaging on every order', headline: 'Everyday home essentials, delivered across Lagos.',
  copy: ['Pots that cook evenly, bedding that washes well and storage that keeps a room calm. Chosen by a family that uses them.', 'Order on the website, by WhatsApp or by Instagram message. Every parcel is checked, sealed and photographed before a rider takes it.'],
  facts: [['200+', 'orders sent every month'], ['7 days', 'to report damage'], ['Mon to Sat', '8:00 am to 6:00 pm']],
  rooms: [['Kitchen', 'pot'], ['Bedding', 'bed'], ['Storage', 'basket'], ['Living', 'couch'], ['Home fragrance', 'candle']],
  popular: [['HW-KIT-POT6-SS', ['6 piece', 'Stainless']], ['HW-BED-SET6-GRY-Q', ['Queen', 'Grey', 'Navy']], ['HW-STO-BSK3-NAT', ['3 piece', 'Natural']], ['HW-LGT-LMP1-BRS', ['Brass finish']]],
  strip: [['Same working day dispatch', 'Paid before 2:00 pm, out the door the same working day.', 'truck'], ['Bank transfer or card', 'Pay the company account or at checkout.', 'card'], ['Sealed and photographed', 'Each parcel is checked and recorded before it leaves.', 'package']],
  about: ['Hearthwell started in 2021 with one table of pots in Ikeja and a phone that did not stop.', 'We are still a family business. We buy carefully, pack carefully and answer our own messages.'],
  team: [['Tunde Kora', 'Managing Director and cofounder', 'TK'], ['Bola Kora', 'Director, Merchandising and cofounder', 'BK'], ['Ngozi Eze', 'Operations Manager', 'NE']]
};

export const testCases = [
  { id: 'c1', title: 'Run: order HW-2610-0412', meta: ['WhatsApp order', 'Stainless pot set, 6 piece and glass lid set', '₦46,000 by bank transfer'], file: [] },
  { id: 'c2', title: 'Run: order HW-2610-0431', meta: ['Website order', 'Two grey bedding sets, queen', '₦52,000 by card'], file: ['Customer note at checkout: “if you don’t have grey send any colour, I trust you”', 'Register note typed by an assistant: “customer ok with navy”'] },
  { id: 'c3', title: 'Run: network outage, Thursday 22 October', meta: ['System unavailable 11:10 am to 3:40 pm', 'Two WhatsApp orders: ₦18,500 (storage basket set and candle) and ₦9,000 (cushion cover set)'], file: ['First customer sent a payment screenshot', 'Second customer wrote “paid”'] }
];

export const caseFile = {
  desk: { title: 'Dispatch desk, Friday 27 November', lines: ['A pad of form HW-DF-2 on the desk beside the scale. 120 unused sheets in the pad.', '200 unused HW-DS-03 sheets, still wrapped, in the stationery cupboard.'] },
  release: { title: 'Release note, SOP v1.0', rows: [['Issued', 'Tuesday 3 November 2026'], ['Distribution', 'Operations, Stock, Dispatch, Finance'], ['Actions on issue', 'Publish the SOP to the shared drive. Print 200 HW-DS-03 sheets. Brief all staff.']] },
  attendance: { title: 'Briefing attendance, 3 November', names: ['Ngozi Eze', 'Femi Adeyemi', 'Chioma Obi', 'Ibrahim Lawal', 'Sani Bello', 'Amaka Nwosu', 'Emeka Okoro', 'Bisi Adeyanju'] },
  times: { title: 'Dispatch times, orders with a defect' },
  register: { title: 'Register extract, address orders', note: 'Address column setting: free text', head: ['Confirmation message', 'Order register', 'Waybill'] }
};

export const frame = {
  lists: [['Order register, orders closed in November', 232, 'Rows keyed into the register'], ['Paper order book', 8, 'Entries from the outage on Saturday 14 November, not keyed'], ['Courier manifest', 244, 'Four lines are repeat deliveries of earlier parcels'], ['Dispatch folder', 229, 'Completed dispatch sheets filed']],
  mix: 'Channel mix for November: website 58%, WhatsApp 29%, Instagram 13%',
  weekly: { head: ['Week starting', 'Website', 'WhatsApp', 'Instagram', 'Orders per day'], rows: [['2 November', '58%', '29%', '13%', '9 to 11'], ['9 November', '59%', '28%', '13%', '8 to 11'], ['16 November', '58%', '28%', '14%', '9 to 10'], ['23 November', '58%', '29%', '13%', '9 to 11']] }
};

export const widen = {
  orders: [
    ['HW-2611-0171', 'WhatsApp', 'Mon 9 Nov, 12:10 pm', 18500], ['HW-2611-0183', 'WhatsApp', 'Tue 10 Nov, 11:30 am', 26000],
    ['HW-2611-0194', 'WhatsApp', 'Wed 11 Nov, 1:45 pm', 38500], ['HW-2611-0207', 'WhatsApp', 'Wed 11 Nov, 3:20 pm', 14500],
    ['HW-2611-0219', 'WhatsApp', 'Thu 12 Nov, 10:50 am', 31500], ['HW-2611-0226', 'Website', 'Fri 13 Nov, 9:40 am', 52000],
    ['HW-2611-0232', 'Website', 'Fri 13 Nov, 1:15 pm', 18900], ['HW-2611-0238', 'WhatsApp', 'Fri 13 Nov, 4:05 pm', 9000]],
  bank: [
    ['Tue 10 Nov 10:52', 26000, 'TRF K EZENWA HW-2611-0183'], ['Wed 11 Nov 13:02', 38500, 'TRF R SALAKO HW-2611-0149'],
    ['Wed 11 Nov 14:41', 14500, 'TRF M UDOH HW-2611-0207'], ['Thu 12 Nov 09:03', 38500, 'TRF B AFOLABI HW-2611-0194'],
    ['Thu 12 Nov 10:17', 13500, 'TRF J OBIORA HW-2611-0219'], ['Fri 13 Nov 15:26', 9000, 'TRF H DANLADI HW-2611-0238']],
  checkout: [['HW-2611-0226', 52000, 'Paid, 13 Nov 08:55'], ['HW-2611-0232', 18900, 'Paid, 13 Nov 12:31']],
  key: ['HW-2611-0171', 'HW-2611-0194', 'HW-2611-0219']
};
