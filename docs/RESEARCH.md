# Gadar — Event operations research

16 December 2026 · Decision support for [PRD section 14](PRD.md#14-open-questions-and-stress-test). Decisions approved. Provider support remains unverified.

## Q3 · Who runs the door?

[Tix Africa](https://help.tix.africa/en/category/check-in-and-event-day-1ur5vm5/) gives check-in staff individual logins for its web scanner. [Luma](https://help.luma.com/p/adding-hosts-and-managers-to-your-event) separates managers from staff who can see guest names and emails and check people in, without export, messaging or editing privileges.

**Decision.** Give the owner full event control and invite staff to a single event. Allow scanning and limited lookup. Hide payment data, exports and editing. Let the owner revoke access. Test that a removed scanner loses access before the next admission.

## Q6–Q7 · When does money move?

[Tix Africa](https://help.tix.africa/en/category/payouts-refunds-and-reports-1hkz8qa/) describes a weekly cycle with a Thursday noon WAT cutoff and possible verification holds. [Luma](https://help.luma.com/p/understanding-payouts-and-event-proceeds) relies on the connected Stripe account’s schedule. [Eventbrite’s US guide](https://www.eventbrite.com/help/en-us/articles/426093/getting-started-with-eventbrite-payment-processing/) describes sending funds three days after completion or on a custom schedule. These examples do not establish Nigerian provider availability or bank arrival times.

**Decision.** Target automatic next-business-day settlement for eligible sales to verified organizers with verified bank accounts. Waiting until the event ends could deter hosts who need revenue for advance costs. Monitor transactions, hold suspicious activity temporarily and request further checks for high-risk events. Investigate provider subaccounts. Confirm provider support, refund funding, dispute liability and failed transfers before promising a date. Display gross sales, organizer-paid fees, refunds, net proceeds and payout status separately.

## Q4, Q8, Q10 · What changes after publication?

[Luma’s update policy](https://help.luma.com/p/updating-event-information) alerts guests about start changes, qualifying venue changes and end-time shifts exceeding three hours. A title edit alone does not trigger email. [Cancellation](https://help.luma.com/p/canceling-an-event) requires management access, offers bulk refunds and normally emails guests before the event. [Tix Africa](https://help.tix.africa/en/article/how-to-hideunhide-your-ticket-1p3s78d/) lets organizers hide a ticket type without affecting existing orders.

**Decision.** Preview the notification before saving schedule or venue changes. Email affected guests with old and new details and preserve their tickets. For postponement without a date, pause sales. For cancellation, stop sales and admission, retain a cancellation notice and order history, email attendees and track refunds individually. Allow deletion of drafts only. Decide whether processing fees are refundable and how to handle guests unable to attend a new date.

## Q9 · What if scanners disagree?

[pretixSCAN](https://docs.pretix.eu/guides/pretixscan/android/) can download orders and sync admissions later. Disconnected devices can each accept the same ticket before synchronization. [Luma wallet passes](https://help.luma.com/p/mobile-wallet-passes) let attendees display QR codes offline. That alone does not establish offline scanner support.

**Decision.** Require online confirmation for V1. Record the first valid scan once, show the prior admission time on repeats and count only one entry even under simultaneous scans. On timeout show “Unable to confirm entry” and recheck the original attempt before retrying. Allow online lookup for unreadable codes. Offline scanning is a post-V1 priority.

## Nigerian payment providers · 16 December 2026

**Recommendation for evaluation only.** Start with Paystack and request a competing quote from Monnify. The approved next-business-day target applies to eligible verified organizers. Standard merchant schedules below do not guarantee marketplace approval or organizer bank receipt.

| Provider | Published local pricing and timing | Marketplace implications |
|---|---|---|
| Paystack | [1.5% + ₦100](https://support.paystack.com/en/articles/2130306), fixed fee waived below ₦2,500, ₦2,000 cap. [Next working day](https://support.paystack.com/en/articles/2125314). | [Zero main share](https://support.paystack.com/en/articles/2132802) explicitly documented. The organizer subaccount then pays the fee. [Refunds](https://support.paystack.com/en/articles/2130434) can consume upcoming payouts or balance. Confirm whose balance funds settled splits. |
| Monnify | [Local cards and USSD at 1.5% capped at ₦2,000 before VAT](https://www.monnify.com/pricing). Standard local settlement by 10 pm daily including weekends. | [Split controls](https://developers.monnify.com/docs/collections/manage-payments/transaction-splitting) allocate proceeds and fees. Confirm 100% routing and timing for external organizer accounts. [Refunds](https://developers.monnify.com/docs/collections/manage-payments/refunds) can debit the merchant wallet. |
| Flutterwave | [2% plus VAT on fees](https://www.flutterwave.com/ng/pricing). [One business day locally](https://flutterwave.com/ng/support/my-account/onboarding-requirements-for-using-flutterwave-in-nigeria). | [Split documentation](https://developer.flutterwave.com/docs/split-payments) assigns disputes and chargebacks to the platform account. |
| Kora | [Default local settlement](https://developers.korapay.com/docs/local-settlements) is instant for transfers and next day for cards. | Obtain a comparable quote and written organizer-level split terms before ranking. |

### Qualification tests for Q6 and Q7

1. Obtain written acceptance for advance event ticket sales with independent organizers, including identity checks, bank validation, payout schedules and selective holds.
2. Run two simultaneous organizers with opposite fee preferences. Check ticket price, checkout total, provider deduction, organizer proceeds and zero Gadar revenue. A split fee setting alone cannot charge an attendee.
3. Test Friday and holiday settlements, failed bank credits and reconciliation by organizer.
4. Cancel after payout with no remaining organizer balance. Confirm who funds refunds, original fees and chargebacks, whether unrelated organizers can be debited and how outstanding amounts are recovered.
5. Compare total cost for the same ticket mix including VAT, account checks, settlement charges and refund costs. Prefer Monnify if it confirms equivalent controls and lower total cost.
