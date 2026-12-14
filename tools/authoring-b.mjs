// Private source: checklist, approvals, sampling, inspection, cause and effectiveness banks.
const K = (t, m = {}) => ({ t, k: 1, ...m });
const W = (t, m = {}) => ({ t, ...m });

export const lines = [
  { a: 'L1', name: 'Dispatch Checker is not the person who picked the order', req: 1,
    ev: [K('Picker named on the picking list and checker named on the dispatch sheet'), W('Picker named on the picking list and checker logged in the order register'), W('Picker named in the staff chat and checker named on the dispatch sheet'), W('Picker named in the staff chat and checker logged in the order register')],
    fa: [K('Hold the parcel for the other Dispatch Checker to repeat the whole check'), W('Hold the parcel for the other Dispatch Checker to countersign the first check'), W('Hold the parcel for a second Stock Assistant to repeat the whole check'), W('Hold the parcel for a second Stock Assistant to countersign the first check')] },
  { a: 'L2', name: 'Payment shows confirmed', req: 1,
    ev: [K('Bank app credit or checkout report entry matched to the order reference'), W('Bank app credit or checkout report entry matched to the customer name'), W('Register payment column or customer alert matched to the order reference'), W('Register payment column or customer alert matched to the customer name')],
    fa: [K('Hold the parcel, refer it to the Finance Officer and check again after her action'), W('Hold the parcel, refer it to the Finance Officer and release on her chat reply'), W('Hold the parcel, refer it to the order assistant and check again after their action'), W('Hold the parcel, refer it to the order assistant and release on their chat reply')] },
  { a: 'L3', name: 'Product code on each item equals the picking list', req: 1, fault: 'F2',
    ev: [K('Code on each item label against the code on the picking list', { d: 1 }), W('Code on each item label against the wording on the confirmation message', { f: 7 }), W('Code on each bay label against the code on the picking list', { f: 7 }), W('Code on each bay label against the wording on the confirmation message', { f: 7 })],
    fa: [K('Hold the parcel and have the Stock Assistant pick again by product code', { n: 'Parcel held. Returned to the Stock Assistant to pick again by the code on the item label.' }), W('Hold the parcel and have the Stock Assistant pick again by product description', { f: 7, n: 'Parcel held. The Stock Assistant brought another pot set that matched the description on the order.' }), W('Hold the parcel and let the Dispatch Checker swap it by product code', { f: 2, n: 'Parcel held. Sani fetched a replacement himself and passed it at his own desk.' }), W('Hold the parcel and have the Dispatch Checker swap the item by product description', { f: 2, n: 'Parcel held. Sani fetched a pot set matching the description and passed it at his own desk.' })] },
  { a: 'L4', name: 'Quantity equals the picking list', req: 1,
    ev: [K('Items counted in the parcel against the quantity on the picking list'), W('Items counted in the parcel against the piece count on the waybill'), W('Picker’s ticks on each line against the quantity on the picking list'), W('Picker’s ticks on the list against the piece count on the waybill')],
    fa: [K('Hold the parcel for the Stock Assistant to complete it before release'), W('Hold the parcel for the Stock Assistant to send the balance as a second parcel'), W('Hold the parcel for the order assistant to amend the quantity'), W('Hold the parcel for the order assistant to amend the quantity and bill the balance')] },
  { a: 'L5', name: 'Item is undamaged and the parcel is sealed', req: 1,
    ev: [K('Item and seal looked over by the checker at the dispatch desk'), W('Item and seal looked over by the picker at the picking bay'), W('Photo of item and seal sent to the checker at the dispatch desk'), W('Photo of item and seal filed by the picker at the picking bay')],
    fa: [K('Hold the parcel for the Stock Assistant to replace or reseal, then check again'), W('Hold the parcel for the Stock Assistant to replace or reseal, then release at once'), W('Hold the parcel for the checker to reseal at the desk, then check again'), W('Hold the parcel for the checker to reseal at the desk, then release it')] },
  { a: 'L6', name: 'Waybill delivery details are correct', req: 1, fault: 'F1',
    ev: [K('Name, address and phone on the waybill against the confirmation message', { d: 1 }), W('Name, address and phone on the waybill against the typed order register entry', { f: 7 }), W('Name and address on the waybill against the confirmation message', { f: 3 }), W('Name and address on the waybill against the order register', { f: 3 })],
    fa: [K('Hold the parcel for the order assistant to correct it from the confirmation message', { n: 'Parcel held. The order assistant reprinted the waybill from the confirmation message.' }), W('Hold the parcel for the order assistant to correct it from the order register', { f: 7, n: 'Parcel held. The order assistant reprinted the waybill from the register. The number still ends 4271.' }), W('Hold the parcel for the courier dispatcher to correct it from the confirmation message', { f: 2, n: 'Parcel held. The courier dispatcher replied that riders carry the waybill as given.' }), W('Hold the parcel for the courier dispatcher to correct it from the order register', { f: 2, n: 'Parcel held. The courier dispatcher replied that riders carry the waybill as given.' })] },
  { a: 'L7', name: 'Courier handover record is complete', req: 1, fault: 'F3',
    ev: [K('Waybill number, rider name and phone, time, parcel count and parcel photo', { d: 1 }), W('Waybill number, rider name and phone, plate number and tracking link', { f: 5 }), W('Waybill number, rider signature, time, parcel count and courier tracking link', { f: 5 }), W('Waybill number, rider signature, plate number and parcel photo', { d: 1, lat: 1 })],
    fa: [K('Keep the parcel until the Dispatch Checker has completed every entry', { n: 'Parcel held. Sani photographed the sealed parcel and completed the entry.' }), W('Keep the parcel until the rider signs and the checker completes it later', { f: 4, n: 'The rider signed and left. The entry was to be completed later.' }), W('Keep the parcel until the dispatcher sends the entries', { f: 2, n: 'Parcel held. The courier dispatcher sent no photo. The parcel stayed on the desk.' }), W('Keep the parcel until the Operations Manager signs the incomplete entry', { f: 4, n: 'Ngozi signed the entry as it stood. The parcel left with no photo on file.' })] },
  { a: 'L8', name: 'Approval reference is entered for any price change or substitution', req: 1,
    ev: [K('Reference written on the sheet and found in the approval record'), W('Reference written on the sheet and found in the register notes'), W('Approver’s chat reply copied to the sheet and found in the approval record'), W('Approver’s chat reply copied to the sheet and found in the register notes')],
    fa: [K('Hold the parcel for the order assistant to get approval from the delegated approver'), W('Hold the parcel for the order assistant to get fresh written agreement from the customer'), W('Hold the parcel for the checker to get approval from the delegated approver'), W('Hold the parcel for the checker to get fresh agreement from the customer')] },
  { a: 'L9', name: 'Packing slip is inside the parcel', ev: [W('Packing slip seen in the parcel before it is sealed'), W('Packing slip ticked on the picking list by the picker'), W('Packing slip printed from the register for the order'), W('Packing slip copy filed with the dispatch sheet')], fa: [W('Hold the parcel for the checker to print and add a slip'), W('Hold the parcel for the order assistant to print a slip'), W('Hold the parcel for the picker to reopen and add a slip'), W('Hold the parcel for the courier to carry the slip by hand')] },
  { a: 'L10', name: 'Parcel weight is within the courier’s weight band', ev: [W('Scale reading against the band on the courier booking'), W('Scale reading against the band on the picking list'), W('Product list weight against the band on the booking'), W('Product list weight against the band on the waybill')], fa: [W('Hold the parcel for the Stock Assistant to split the order'), W('Hold the parcel for the order assistant to rebook the courier'), W('Hold the parcel for the checker to change the booked band'), W('Hold the parcel for the Finance Officer to price the band')] },
  { a: 'L11', name: 'Customer is told the dispatch time', ev: [W('Sent message in the customer chat showing the time'), W('Note in the register showing when the customer was told'), W('Call log showing the number dialled and the time'), W('Email in the outbox showing the time and reference')], fa: [W('Hold the parcel for the order assistant to send the message'), W('Hold the parcel for the checker to phone the customer'), W('Hold the parcel for customer care to confirm receipt'), W('Hold the parcel for the courier to call from the road')] },
  { a: 'L12', name: 'Stock list is updated for the picked items', ev: [W('Stock list quantity reduced by the picked quantity'), W('Picking list closed with the Stock Assistant’s initials'), W('Shelf count matching the stock list after picking'), W('Register note showing the stock list entry changed')], fa: [W('Hold the parcel for the Stock Assistant to post the quantity'), W('Hold the parcel for the checker to post the quantity'), W('Hold the parcel for the order assistant to add a note'), W('Hold the parcel for a shelf recount before the posting')] }
];

export const approvers = ['Dispatch Checker', 'Finance Officer', 'Managing Director', 'Operations Manager', 'Order Operations Assistant'];
export const evidenceSets = ['Change record, test record', 'Complaint log entry, payment record, return or photo evidence', 'Customer’s written agreement, stock list entry', 'Order value, reduction requested, reason', 'Payment record, bank statement line'];
export const alternates = ['Managing Director', 'No alternate named', 'Operations Manager', 'Operations Manager, Managing Director told the same day'];
export const matrix = [
  { id: 'a', t: 'Price reduction of ₦2,600 on a ₦52,000 order', key: [3, 3, 0] },
  { id: 'b', t: 'Substitution of a navy bedding set for an out of stock grey set', key: [3, 2, 0] },
  { id: 'c', t: 'Refund of ₦24,500 for a damaged dinner set', key: [2, 1, 3] },
  { id: 'd', t: 'Revision of the dispatch checklist', key: [3, 0, 0] }
];
export const refundLanes = [
  { id: 'prep', t: 'Prepare the request', key: 'Order Operations Assistant' },
  { id: 'verify', t: 'Verify the evidence', key: 'Finance Officer' },
  { id: 'approve', t: 'Approve', key: 'Managing Director' },
  { id: 'pay', t: 'Pay', key: 'Finance Officer' },
  { id: 'record', t: 'Record on the order', key: 'Order Operations Assistant' }
];
export const compCheck = [K('Managing Director matches the weekly bank statement to the refund log'), W('Managing Director reviews the entries on the refund log each week'), W('Finance Officer matches each weekly bank statement against the refund log'), W('Finance Officer reviews the entries on the refund log each week')];

export const s4sub = {
  version: [K('v0.2'), W('v0.1'), W('v1.0'), W('v2.0')],
  status: [K('Awaiting approval'), W('In review'), W('Approved'), W('Issued')],
  approver: [K('Operations Manager'), W('Managing Director'), W('Order Operations Assistant'), W('Dispatch Checker')]
};

export const s5 = {
  population: [K('Orders closed in November'), W('Orders confirmed in November'), W('Orders dispatched in November'), W('Orders registered in November')],
  unit: [K('One order'), W('One parcel'), W('One order line'), W('One customer')],
  frame: [K('Order register plus paper order book'), W('Order register plus courier manifest'), W('Dispatch folder plus paper order book'), W('Courier manifest plus dispatch folder')],
  coverage: [K('Sample drawn from the whole frame'), W('Full check of every order in the frame'), W('Targeted check of orders above ₦50,000'), W('Full check of one sales channel')],
  method: [K('Stratified by channel'), W('Simple random'), W('Systematic, every sixth order'), W('Cluster by week')],
  size: [W('24'), W('28'), K('30'), K('40'), K('50'), W('55')],
  reasons: [K('The month’s orders outnumber the team’s checking capacity'), K('Order volume and channel mix held steady through November'), K('A payment defect carries a high business cost'), W('Ten percent of a month’s orders is the policy minimum'), W('Results are due before the month closes'), W('Instagram orders carry the highest error rate')],
  frequency: [K('Monthly'), W('Weekly'), W('Quarterly'), W('Every 100 orders')],
  checks: [K('Product and code'), K('Quantity'), K('Delivery details'), K('Payment status'), K('Handover evidence'), K('Dispatch time'), W('Courier cost'), W('Customer satisfaction score')],
  checker: [K('Order Operations Assistant who did not enter the order'), W('Order Operations Assistant who entered and closed the order'), W('Dispatch Checker who did not release the parcel'), W('Dispatch Checker who did release the parcel')],
  record: [K('Check sheet and error log'), W('Dispatch sheet and approval record'), W('Register and stock list'), W('Handover record and bank statement')],
  trigger: [K('Critical defect, or defects in 10% of a channel’s sample: check that channel’s orders for the week'), W('Critical defect, or defects in 10% of a channel’s sample: check that channel’s orders for the month'), W('Critical defect, or defects in 10% of the whole sample: check all orders for the week'), W('Critical defect, or defects in 10% of the whole sample: check all orders for the month')]
};

export const categories = ['Wrong product', 'Wrong quantity', 'Incorrect address', 'Payment not confirmed before release', 'Missing handover evidence', 'Late dispatch'];

export const s6 = {
  basis: [K('Orders with a defect as a share of orders sampled'), W('Defects found as a share of orders sampled'), W('Defects found as a share of all checks made'), W('Orders with a defect as a share of orders closed in total')],
  trigger: ['Website, WhatsApp and Instagram', 'Website and WhatsApp', 'Website and Instagram', 'WhatsApp and Instagram', 'Website only', 'WhatsApp only', 'Instagram only', 'No channel'],
  errType: ['Authorization', 'Duplicate', 'Hand off', 'Incorrect', 'Inconsistent', 'Invalid', 'Missing', 'Processing', 'Timing'],
  errGrade: ['Critical', 'High', 'Standard', 'Low'],
  errKey: { 'Incorrect address': ['Incorrect', 'High'], 'Missing handover evidence': ['Missing', 'Standard'], 'Wrong product': ['Processing', 'High'], 'Late dispatch': ['Timing', 'Standard'], 'Wrong quantity': ['Processing', 'High'], 'Payment not confirmed before release': ['Authorization', 'Critical'] },
  contain: [
    K('Ask the courier dispatcher to hold the parcel for HW-2611-0188', { tag: 'hold' }),
    K('Report the order to the Operations Manager and Finance Officer today'),
    K('Check every order released 9 to 13 November against the bank app', { tag: 'earlier' }),
    W('Cancel order HW-2611-0188 and block the customer’s phone number'),
    W('Pause all dispatches until the company bank account is reviewed'),
    W('Message every November customer asking them to confirm payment'),
    W('Ask this customer for a new screenshot showing the bank time stamp'),
    W('Reset every November order in the register to Awaiting payment')
  ],
  correction: [K('Reset the payment status in the register from the bank app'), W('Reset the payment status in the register from the customer’s alert'), W('Mark the order Paid and add a note to the row'), W('Delete the register row and key the order again')],
  verification: [K('Finance Officer confirms the corrected entry in the bank app'), W('Order Operations Assistant reads through the register row again'), W('Dispatch Checker confirms the status with the rider'), W('Customer confirms the status by a return message')],
  notification: [K('Customer care contacts the customer about the unpaid order'), W('Operations Manager contacts the customer about the unpaid order'), W('Order assistant asks the customer to resend the bank alert'), W('No contact with the customer until the payment shows')]
};

export const causes = [
  { id: 'k1', t: 'Old dispatch form HW-DF-2 is still on the dispatch desk', br: ['Method', 'Information'], ev: 'Supported' },
  { id: 'k2', t: 'Dispatch Checkers missed the 3 November briefing', br: ['People'], ev: 'Contradicted' },
  { id: 'k3', t: 'Afternoon volume leads to skipped checks', br: ['Environment'], ev: 'Contradicted' },
  { id: 'k4', t: 'The register address cell takes any text', br: ['System'], ev: 'Supported' },
  { id: 'k5', t: 'Riders misread waybills', br: ['Information'], ev: 'Not covered' },
  { id: 'k6', t: 'The v1.0 release had no step for withdrawing old forms', br: ['Method'], ev: 'Supported' }
];
export const branches = ['Environment', 'Information', 'Measurement', 'Method', 'People', 'System'];
export const evidenceStatus = ['Supported', 'Contradicted', 'Not covered'];
export const labels = ['Fact', 'Estimate', 'Assumption'];
export const rungs = [
  [K('Five parcels passed the dispatch check with a wrong waybill address', { lab: 'Fact' }), W('Three of the five register rows already held a wrong address before dispatch', { lab: 'Fact' }), W('Most of the month’s address errors start in WhatsApp orders', { lab: 'Estimate' }), W('Customers changed their addresses after they had confirmed', { lab: 'Assumption' })],
  [K('The checks were recorded on HW-DF-2, with no evidence column', { lab: 'Fact' }), W('HW-DS-03 sets out its check lines beside a separate evidence column', { lab: 'Fact' }), W('The checkers had too little time at the dispatch desk', { lab: 'Estimate' }), W('The checkers did not read the new sheet before using it', { lab: 'Assumption' })],
  [K('Unused HW-DF-2 sheets stayed on the desk after v1.0 was issued', { lab: 'Fact' }), W('Printed HW-DS-03 sheets were still stored in the cupboard', { lab: 'Fact' }), W('The checkers find the shorter old form quicker to complete', { lab: 'Estimate' }), W('Somebody reprinted the old sheets by mistake after the release', { lab: 'Assumption' })],
  [K('The release actions assigned nobody to withdraw old forms', { lab: 'Fact' }), W('The release actions included printing and briefing', { lab: 'Fact' }), W('Staff expect the Operations Manager to look after documents', { lab: 'Estimate' }), W('The Managing Director did not approve the new sheet design', { lab: 'Assumption' })]
];
export const actions = [
  K('Remove all HW-DF-2 sheets from the desk and put HW-DS-03 sheets there', { cls: 'strong', owner: 'Dispatch Checker' }),
  K('Add a release step, with an owner, that withdraws superseded forms', { cls: 'strong', owner: 'Operations Manager' }),
  K('Number each HW-DS-03 sheet and have the register refuse unnumbered checks', { cls: 'control', owner: 'Operations Manager' }),
  W('Show a register warning when a dispatch check has no sheet number', { cls: 'warning', owner: 'Operations Manager' }),
  W('Send both Dispatch Checkers a signed notice with HW-DS-03 attached', { cls: 'weak' }),
  W('Run a second briefing on HW-DS-03 with a practice parcel for all staff', { cls: 'weak' }),
  W('Add a separate address tick line to HW-DF-2 and reprint the pad', { cls: 'weak' }),
  W('Add a third Dispatch Checker to cover the afternoon dispatch window', { cls: 'off' }),
  W('Move deliveries to a courier that confirms addresses before pickup', { cls: 'off' })
];
export const owners = ['Dispatch Checker', 'Finance Officer', 'Managing Director', 'Operations Manager', 'Stock Assistant'];
export const dueDates = [K('Friday 4 December 2026'), K('Friday 18 December 2026'), W('Friday 15 January 2027'), W('Friday 22 January 2027')];
export const checksBank = [K('Follow up sample under the same plan shows no repeat of the category'), W('Operations Manager confirms in writing that the action has been done'), W('Dispatch Checkers confirm in writing that they have read the notice'), W('Customer complaints about wrong addresses fall over the next month')];

export const s8 = {
  basis: [K('Share of sampled orders with a defect, same plan as November'), W('Share of sampled orders with a defect, full check of January'), W('Count of defects per sampled order, same plan as November'), W('Count of defects per sampled order, full check of January')],
  result: [K('Close records for categories with no repeat and keep the others open'), W('Close every November record and open new ones for January defects'), W('Keep every November record open until a month shows no defects'), W('Close records for categories that appeared again and keep the others open')],
  monitoring: [K('Continue the monthly stratified sample under the same plan'), W('Pause sampling until a new complaint about an order arrives'), W('Replace sampling with a full check of every closed order'), W('Move to a quarterly stratified sample under the same plan')],
  crit: [K('Handover record complete and the attached sheet’s version matches the document register'), W('Handover record complete and the attached sheet carries the checker’s signature'), W('Courier booking confirmed and the attached sheet’s version matches the document register'), W('Courier booking confirmed and the attached sheet carries the checker’s signature')],
  ev: [K('Version on the attached sheet against the document register entry'), W('Version on the attached sheet against the dispatch desk pad'), W('Signature on the attached sheet against the document register entry'), W('Signature on the attached sheet against the pad on the dispatch desk')],
  fa: [K('Keep the order open and report the sheet to the Operations Manager that day'), W('Keep the order open and copy the entries onto a current sheet that day'), W('Close the order and report the sheet to the Operations Manager at month end'), W('Close the order and copy the entries onto a current sheet at month end')],
  who: [K('Order Operations Assistant closing the order'), W('Dispatch Checker who completed the sheet'), W('Dispatch Checker who did not complete the sheet'), W('Operations Manager at the monthly sample')],
  history: [K('v1.1: sheet version check added at order closure after repeat address defects'), W('v1.1: sheet version check added at order closure after a layout change'), W('v1.1: dispatch sheet check moved to order closure after repeated address defects'), W('v1.1: dispatch check moved to order closure after a layout change')],
  version: [K('v1.1'), W('v1.0'), W('v2.0'), W('v0.3')],
  status: [K('Awaiting approval'), W('Approved'), W('Issued'), W('In review')],
  approver: [K('Operations Manager'), W('Managing Director'), W('Order Operations Assistant'), W('Dispatch Checker')]
};
