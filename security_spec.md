# Security Specification: Nethmi kavisha Birthday Invitation

## 1. Data Invariants
1. **Invitation Integrity**: Only verified host admins (`subashheshan009@gmail.com` with `email_verified == true` or UID present in `/admins/{uid}`) may create, update, or delete `/invitations/{inviteId}`. Guests may only read individual invitations (`get`).
2. **Valid Maps URLs**: `googleMapsUrl` must strictly use `https://` on a Google Maps domain (`google.com/maps`, `maps.google.com`, `maps.app.goo.gl`, `goo.gl/maps`), preventing `javascript:` or phishing URL injection.
3. **Zero PII in Public RSVPs**: `/rsvps/{rsvpId}` collects only `guestName`, `attendance`, `guestCount`, `wish`, `inviteId`, and `createdAt`. No email, phone, or street address is stored or exposed.
4. **Attendance & Guest Count Sync**: `attendance == 'declining'` requires `guestCount == 0`; `attendance == 'attending'` requires `guestCount` to be an integer between `1` and `10`.
5. **Immutable Guest Entries**: Public guests can submit a new RSVP (`create`) but cannot modify (`update`) or delete (`delete`) any existing guest's response. Only verified host admins can moderate/delete entries.
6. **Temporal Integrity**: `createdAt` on `/rsvps/{rsvpId}` and `updatedAt` on `/invitations/{inviteId}` must strictly equal `request.time`.
7. **Scoped Queries**: `allow list` on `/rsvps` strictly evaluates `resource.data.inviteId == 'nethmi-2027'`, preventing cross-event query scraping.

## 2. The "Dirty Dozen" Attack Payloads
1. **Shadow Field on RSVP**: `{ inviteId: "nethmi-2027", guestName: "Ava", attendance: "attending", guestCount: 2, wish: "Happy birthday!", createdAt: "<serverTime>", isAdmin: true }` -> DENIED (`hasOnly`).
2. **Invalid Attendance Count**: `{ inviteId: "nethmi-2027", guestName: "Ben", attendance: "declining", guestCount: 5, wish: "", createdAt: "<serverTime>" }` -> DENIED (declining must have `guestCount == 0`).
3. **Guest Count Overflow**: `{ inviteId: "nethmi-2027", guestName: "Clara", attendance: "attending", guestCount: 999, wish: "Yay", createdAt: "<serverTime>" }` -> DENIED (`guestCount <= 10`).
4. **Wish Size Bomb**: `{ inviteId: "nethmi-2027", guestName: "Dev", attendance: "attending", guestCount: 1, wish: "<401+ chars>", createdAt: "<serverTime>" }` -> DENIED (`wish.size() <= 400`).
5. **Forged RSVP Timestamp**: `{ inviteId: "nethmi-2027", guestName: "Eli", attendance: "attending", guestCount: 1, wish: "Cheers", createdAt: "2020-01-01T00:00:00Z" }` -> DENIED (`createdAt == request.time`).
6. **Wrong Invite ID Injection**: `{ inviteId: "other-event", guestName: "Fay", attendance: "attending", guestCount: 1, wish: "Hi", createdAt: "<serverTime>" }` -> DENIED (`inviteId == 'nethmi-2027'`).
7. **Poisoned Document ID**: Creating `/rsvps/` with a 300-character ID or invalid characters (`../bad`) -> DENIED (`isValidId`).
8. **Guest Editing Another RSVP**: Unauthenticated or non-admin `update` on `/rsvps/{rsvpId}` changing `wish` -> DENIED (`isAdmin()`).
9. **Spoofed Unverified Host Email**: Signed-in user with `email: "subashheshan009@gmail.com"` and `email_verified: false` updating `/invitations/nethmi-2027` -> DENIED (`email_verified == true`).
10. **Malicious Google Maps URL**: Host update setting `googleMapsUrl: "javascript:alert(1)"` -> DENIED (regex guard).
11. **Oversized Schedule Array**: Host update with 12 items in `schedule` -> DENIED (`schedule.size() <= 8`).
12. **Self-Assigned Admin Record**: Authenticated user creating `/admins/{ownUid}` with `{ role: "host" }` -> DENIED (client writes completely disabled).
