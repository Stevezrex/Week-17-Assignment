// Private source of option banks. Never published. First option in a list is the key unless k is set.
const K = (t, m = {}) => ({ t, k: 1, ...m });
const W = (t, m = {}) => ({ t, ...m });

export const roles = ['Courier', 'Dispatch Checker', 'Finance Officer', 'Managing Director', 'Operations Manager', 'Order Operations Assistant', 'Stock Assistant'];
export const records = ['Approval record', 'Bank app and checkout report', 'Checkout page', 'Confirmation message', 'Courier handover record', 'Dispatch sheet', 'Order register', 'Paper order book', 'Payment screenshot', 'Picking list', 'Sales chat summary', 'Stock list'];

export const s1 = {
  owner: [K('Operations Manager'), W('Managing Director'), W('Finance Officer'), W('Order Operations Assistant')],
  trigger: [K('Confirmation message saved to the order folder'), W('Customer places the order on the website or in chat'), W('Order row entered and visible in the order register'), W('Payment shown in bank app or checkout report')],
  end: [K('Handover record complete and order closed'), W('Parcel with the rider and dispatch sheet filed'), W('Parcel delivered and courier fee settled'), W('Customer receipt confirmed and logged in chat')],
  outScope: [K('Complaint handling'), K('Customer dispatch notices'), K('Stock level updates'), W('Payment confirmation'), W('Approval of price changes and substitutions'), W('Courier handover recording')],
  srcName: [K('Confirmation message'), W('Order register'), W('Customer account on the website'), W('Sales chat summary')],
  srcPay: [K('Bank app and checkout report'), W('Register and stock list'), W('Payment screenshot and chat'), W('Bank alert and customer message')],
  srcCode: [K('Stock list'), W('Picking list'), W('Order register'), W('Confirmation message')]
};
export const practiceChoices = ['Keep as an official step', 'Replace with the controlled method', 'Leave out of the SOP', 'Refer to the Operations Manager before deciding'];
export const practices = [
  { id: 'p1', t: 'Finance releases Instagram orders on the customer’s payment screenshot when the bank app is slow', key: 'Replace with the controlled method' },
  { id: 'p2', t: 'Order assistants note orders in a phone notes app before typing them into the register', key: 'Leave out of the SOP' },
  { id: 'p3', t: 'The Dispatch Checker photographs the sealed parcel beside its label before the rider leaves', key: 'Keep as an official step' }
];

// d = failures the criterion catches. lat = catches but loses the mark. f = finding when it misses.
// o = outcome of a failure handling option. n = what happened on the run.
export const blocks = [
  { a: 'B1', name: 'Enter the confirmed order', role: 'Order Operations Assistant', record: 'Order register' },
  { a: 'B2', name: 'Check the typed order', role: 'Order Operations Assistant', record: 'Confirmation message',
    crit: [
      K('Register name, phone, address, landmark, items and quantities equal the confirmation message', { d: ['F1'] }),
      W('Register name, address, items, quantities, prices and order total equal the confirmation message', { f: 3 }),
      W('Register name, phone, address, landmark, items and quantities equal the checkout report', { f: 7 }),
      W('Register name, address, items, quantities, prices and order total equal the checkout report', { f: 7 })
    ],
    fail: [
      K('Hold the order, correct the row from the confirmation message and check the row again', { o: 'done', n: { F1: 'She held the order, corrected the number from the confirmation message and checked the row again. Both numbers now end 4217.' } }),
      W('Hold the order, send the confirmation message to the Operations Manager and release on her reply', { o: 'stopped', f: 2, n: { F1: 'She held the order and sent the confirmation message to Ngozi. No reply was recorded by 6:00 pm. The row was unchanged and the order was still on hold.' } }),
      W('Hold the order, fix the row from the sales chat summary and release it for picking', { o: 'wrong', f: 7, n: { F1: 'She opened the sales chat summary and found no phone number in it. She asked Emeka, who took the chat, typed the number he read from his own handset, ending 4271, and released the order.' } }),
      W('Hold the order, send the sales chat summary to the Operations Manager and check the row again', { o: 'stopped', f: 4, n: { F1: 'She sent the sales chat summary to Ngozi. The summary carries no phone number. The row was unchanged at 6:00 pm and the order was still on hold.' } })
    ] },
  { a: 'B3', name: 'Confirm payment', role: 'Finance Officer', record: 'Bank app and checkout report',
    crit: [
      K('Bank app credit matches the order total and order reference, or checkout report shows Paid', { d: ['F6'] }),
      W('Bank app credit matches the order total and customer name, or order register shows Paid', { d: ['F6'], lat: 1 }),
      W('Customer bank alert matches the order total and order reference, or order register shows Paid', { f: 7 }),
      W('Customer bank alert matches the order total and customer name, or checkout report shows Paid', { f: 7 })
    ],
    fail: [
      K('Set Awaiting payment, keep it off picking and have Finance look again at the next refresh', { o: 'done', n: { F6: 'Both orders were set to Awaiting payment and kept off the picking list. Femi looked again at each refresh. The credits showed at 4:00 pm and 5:00 pm and both orders then moved on.' } }),
      W('Set Awaiting payment, keep it off picking and send the transfer receipt to the Operations Manager', { o: 'stopped', f: 4, n: { F6: 'Both orders were kept off the picking list. She sent the screenshot for PB-0001 to Ngozi and had nothing to send for PB-0002. No decision was recorded by close of day.' } }),
      W('Set Awaiting payment, release it for picking and send the transfer receipt to Finance', { o: 'beyond', f: 2, release: 1, n: { F6: 'She sent the screenshot to Femi and passed both orders to the Stock Assistant. Both were picked while the bank app showed no credit.' } }),
      W('Set Awaiting payment, release it for picking and have the Operations Manager look at the next refresh', { o: 'beyond', f: 2, release: 1, n: { F6: 'Both orders went to the Stock Assistant and were picked. Ngozi replied at 5:30 pm asking Femi to look.' } })
    ] },
  { a: 'B4', name: 'Confirm stock', role: 'Stock Assistant', record: 'Stock list',
    crit: [
      K('Stock list quantity is equal to or above the ordered quantity for each product code', { d: ['F4'] }),
      W('Shelf count total is equal to or above the ordered quantity for each product type', { f: 7 }),
      W('Shelf count total is above the stated reorder level for each product code ordered', { f: 7 }),
      W('Stock list quantity is above the stated reorder level for each product type ordered', { f: 3 })
    ],
    fail: [
      K('Hold the whole order and ask the Operations Manager to decide how it will be met', { o: 'done', n: { F4: 'Both sets were held and the shortage went to Ngozi. She replied the same afternoon: offer a substitute through the approval route.' } }),
      W('Release the units in stock and ask the Operations Manager to decide on the balance', { o: 'wrong', f: 4, n: { F4: 'One grey set was released for picking and the shortage went to Ngozi. A parcel with one set reached the dispatch desk for an order of two.' } }),
      W('Hold the whole order and ask the Stock Assistant to pick the closest substitute item', { o: 'beyond', f: 2, subst: 1, n: { F4: 'Chioma chose a navy set as the closest match and set it aside with the grey one.' } }),
      W('Release units in stock and ask the Stock Assistant to substitute the balance', { o: 'beyond', f: 2, subst: 1, n: { F4: 'One grey set was released and Chioma added a navy set for the balance.' } })
    ] },
  { a: 'B5', name: 'Clear price changes and substitutions', role: 'Order Operations Assistant', record: 'Approval record',
    crit: [
      K('Approval record shows the delegated approver, date, reference and change before the change is made', { d: ['F5'] }),
      W('Approval record shows the Operations Manager’s initials, date, reference and change before the change is made', { d: ['F5'], lat: 1 }),
      W('Approval record shows the delegated approver, date, reference and change before release', { f: 6 }),
      W('Approval record shows the Operations Manager’s initials, date, reference and change before release', { f: 6 })
    ],
    fail: [
      K('Make no change, hold the order and send the request to the approver in the delegation', { o: 'done', n: { F5: 'No line was changed. The order was held and the request went to Ngozi with the customer’s note. She completed the approval record before anything was picked.' } }),
      W('Make no change, hold the order and send the request to the Operations Manager for signature', { o: 'latent', n: { F5: 'No line was changed. The order was held and the request went to Ngozi with the customer’s note. She completed the approval record before anything was picked.' } }),
      W('Make the change, hold the parcel and send it to the approver in the delegation', { o: 'beyond', f: 6, early: 1, n: { F5: 'She changed one line to navy in the register, then sent the request to Ngozi. The navy set was picked before any reply.' } }),
      W('Make the change, hold the parcel and send it to the Operations Manager to sign', { o: 'beyond', f: 6, early: 1, n: { F5: 'She changed one line to navy in the register, then sent the request to Ngozi. The navy set was picked before any reply.' } })
    ] },
  { a: 'B6', name: 'Pick the items', role: 'Stock Assistant', record: 'Picking list',
    crit: [
      K('Product code on each item label equals the product code on the picking list', { d: ['F2'] }),
      W('Product wording on each item label equals the item wording on the confirmation message', { f: 3 }),
      W('Product code on each bay label equals the product code on the confirmation message', { f: 7 }),
      W('Product wording on bay labels matches the wording on the picking list', { f: 7 })
    ],
    fail: [
      K('Hold the order, return the item and have the Stock Assistant pick again by product code', { o: 'done', n: { F2: 'Chioma returned the nonstick set to its bay and picked again by the code on the item label. The label reads HW-KIT-POT6-SS.' } }),
      W('Hold the order, return the item and have the Stock Assistant pick again from the labelled bay', { o: 'wrong', f: 7, n: { F2: 'Chioma returned the set and took another from the same bay. It went to the dispatch desk.' } }),
      W('Hold the order, return the item and have the Dispatch Checker pick again by product code', { o: 'beyond', f: 2, n: { F2: 'Sani left the desk, took a set from the bay himself and put it straight on the bench for his own check.' } }),
      W('Hold the order, return the item and have the Dispatch Checker repick from its bay', { o: 'wrong', f: 7, n: { F2: 'Sani took another set from the same bay at the desk. It went on to dispatch.' } })
    ] },
  { a: 'B7', name: 'Check the parcel before release', role: 'Dispatch Checker', record: 'Dispatch sheet',
    crit: [
      K('Item codes and count match the picking list, waybill matches the confirmation message, payment shows in bank app or checkout report', { d: ['F1', 'F2'] }),
      W('Item codes and count match the picking list, waybill matches the order register, payment shows Paid in the order register', { d: ['F2'], f: 7 }),
      W('Item names and count match the picking list, waybill matches the confirmation message, payment shows Paid in the order register', { d: ['F1'], f: 3 }),
      W('Item names and quantities match the picking list, waybill details match the order register, payment shows in bank app or checkout report', { f: 3 })
    ],
    fail: [
      K('Hold the parcel, record the failure, return it to the owner of that check and check again', { o: 'done', n: { F1: 'The failure was written on the sheet. The waybill details went back to the order assistant, who corrected them from the confirmation message. The check was repeated.', F2: 'The failure was written on the sheet. The parcel went back to Chioma, who picked HW-KIT-POT6-SS. The check was repeated.' } }),
      W('Hold the parcel, record the failure, return it to the owner of that check and release on reply', { o: 'wrong', f: 4, release: 1, n: { F1: 'The failure was written on the sheet and passed to the order assistant. A reply said it was sorted and Sani released the parcel. The waybill still ends 4271.', F2: 'The failure was written on the sheet and passed to Chioma. She said it was sorted and Sani released the parcel. It still holds HW-KIT-POT6-NS.' } }),
      W('Hold the parcel, record the failure, correct the fault at the dispatch desk and check again', { o: 'beyond', f: 2, n: { F1: 'Sani wrote a new number on the waybill from the register screen, then signed the repeat check himself.', F2: 'Sani swapped the set at the desk from the nearest bay, then signed the repeat check himself.' } }),
      W('Hold the parcel, record the failure, correct it at the desk and release it', { o: 'beyond', f: 2, release: 1, n: { F1: 'Sani wrote a new number on the waybill from the register screen and released the parcel.', F2: 'Sani swapped the set at the desk from the nearest bay and released the parcel.' } })
    ] },
  { a: 'B8', name: 'Hand over to the courier', role: 'Dispatch Checker', record: 'Courier handover record',
    crit: [
      K('Waybill number, rider name and phone, time and parcel count, and a photo of the sealed labelled parcel', { d: ['F3'] }),
      W('Waybill number, rider name and phone, plate number and tracking link, and a copy of the picking list', { f: 5 }),
      W('Waybill number, rider signature, time and parcel count, and a copy of the picking list', { f: 5 }),
      W('Waybill number, rider signature, plate number and tracking link, and a photo of the sealed labelled parcel', { d: ['F3'], lat: 1 })
    ],
    fail: [
      K('Keep the parcel until the Dispatch Checker has taken every missing entry at the desk', { o: 'done', n: { F3: 'The parcel stayed on the desk. Sani photographed it sealed and labelled and completed the entry before the rider left.' } }),
      W('Keep the parcel until the courier dispatcher has sent every missing entry by message', { o: 'stopped', f: 2, n: { F3: 'She messaged the courier dispatcher for the missing entry. The dispatcher replied that riders send no parcel photos. The parcel was still on the desk at close.' } }),
      W('Keep the parcel until the rider signs, then add the missing entries from the desk', { o: 'wrong', f: 4, early: 1, n: { F3: 'The rider signed and left. Sani went to add the photo afterwards. The parcel had gone.' } }),
      W('Keep the parcel until the rider signs, then add the missing entries from the courier’s message', { o: 'wrong', f: 4, early: 1, n: { F3: 'The rider signed and left. No photo came from the courier. The entry stayed without one.' } })
    ] },
  { a: 'B9', name: 'Close the order', role: 'Order Operations Assistant', record: 'Order register' },

  { a: 'X1', name: 'Send the dispatch notice to the customer', extra: 1,
    crit: [W('Notice shows the order reference, waybill number and dispatch date'), W('Notice shows the order reference, rider phone and delivery window'), W('Notice goes after the rider leaves and quotes the waybill number'), W('Notice goes after the order closes and quotes the order reference')],
    fail: [W('Hold the notice and ask the courier dispatcher for the missing detail'), W('Hold the notice and ask the Dispatch Checker for the missing detail'), W('Send the notice with the order reference and follow with the waybill'), W('Send the notice with the delivery window and follow with the waybill')] },
  { a: 'X2', name: 'Update stock quantities after picking', extra: 1,
    crit: [W('Stock list falls by the quantity on each picking list line'), W('Stock list falls by the quantity on each dispatch sheet line'), W('Stock list matches the shelf count for each picked product code'), W('Stock list matches the register total for each picked product code')],
    fail: [W('Hold the picking list open and recount the shelf before posting'), W('Hold the picking list open and compare the register before posting'), W('Post the picked quantity and note the difference for month end'), W('Post the counted quantity and note the difference for month end')] },
  { a: 'X3', name: 'Log and resolve a customer complaint', extra: 1,
    crit: [W('Complaint log shows the reference, issue, evidence and owner'), W('Complaint log shows the reference, issue, remedy and closing date'), W('Customer receives a reply with an owner and next update time'), W('Customer receives a reply with a remedy and expected closing date')],
    fail: [W('Keep the case open and ask the customer for a photo of the item'), W('Keep the case open and ask the courier for the delivery record'), W('Offer a replacement and attach the evidence when it arrives'), W('Offer a refund and attach the evidence when it arrives')] },
  { a: 'X4', name: 'Repeat the dispatch check before closing', extra: 1,
    crit: [W('Closed order shows a second signature on the dispatch sheet'), W('Closed order shows a second count against the picking list'), W('Waybill details equal the confirmation message a second time'), W('Payment status equals the bank app credit a second time')],
    fail: [W('Keep the order open and ask the other checker to repeat it'), W('Keep the order open and ask the courier to confirm the contents'), W('Close the order and note the difference for the monthly sample'), W('Close the order and send the difference to the Operations Manager')] },
  { a: 'X5', name: 'Phone the customer to reconfirm the order', extra: 1,
    crit: [W('Customer repeats the items, quantities and address on the call'), W('Customer repeats the items, total and payment method on the call'), W('Call note records the time, number dialled and customer answer'), W('Call note records the time, agent name and agreed delivery day')],
    fail: [W('Hold the order and call again at the next available hour'), W('Hold the order and message the customer for a call time'), W('Release the order and record that the call went unanswered'), W('Release the order and call again before the rider arrives')] },
  { a: 'X6', name: 'Reconcile receipts to the bank statement', extra: 1,
    crit: [W('Each credit on the statement links to one order reference'), W('Each Paid row in the register links to one statement credit'), W('Day total on the statement equals the day total in the register'), W('Day total on the statement equals the checkout report total')],
    fail: [W('Hold the day open and trace each credit with no reference'), W('Hold the day open and ask customers for their transfer receipts'), W('Post the difference to a holding line for the month end'), W('Post the difference against the oldest unpaid order reference')] }
];

export const fallback = {
  book: { label: 'Order record during an outage', o: [
    K('Paper order book with references numbered in advance'),
    W('Paper order book with the time written against each order', { o: 'wrong', f: 1 }),
    W('Laptop sheet with references numbered in advance', { o: 'wrong', f: 1 }),
    W('Laptop spreadsheet with the time written against each order', { o: 'wrong', f: 1 })] },
  pay: { label: 'Payment status of an outage order', o: [
    K('Unconfirmed until the Finance Officer sees the money'),
    W('Unconfirmed until the customer sends a receipt', { o: 'beyond', f: 7, release: 1 }),
    W('Provisionally paid until the Finance Officer sees the money', { o: 'beyond', f: 2, release: 1 }),
    W('Provisionally paid until the customer sends proof of transfer', { o: 'beyond', f: 2, release: 1 })] },
  key: { label: 'Keying in', o: [
    K('Order Operations Assistant, within one working day of recovery'),
    W('Order Operations Assistant, within two working days of recovery', { o: 'wrong', f: 4 }),
    W('Operations Manager, within one working day of recovery', { o: 'stopped', f: 2 }),
    W('Operations Manager, within two working days of recovery', { o: 'stopped', f: 2 })] },
  rec: { label: 'Reconciliation', o: [
    K('Operations Manager compares the book with the register and signs'),
    W('Operations Manager compares the book with dispatch sheets and signs', { o: 'wrong', f: 5 }),
    W('Keying assistant checks the book with the register and signs', { o: 'wrong', f: 5 }),
    W('Keying assistant checks the book with dispatch sheets and signs', { o: 'wrong', f: 5 })] }
};
