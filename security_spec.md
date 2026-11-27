# Security Specification — SI-PERSURATAN UPT Pelatihan Pertanian

## 1. Data Invariants
1. **Identity & Email Verification**: Every read/write operation requires `request.auth != null && request.auth.token.email_verified == true`.
2. **No Self-Assigned Roles**: A user creating their own `/staffProfiles/{uid}` document can ONLY set `role: 'pending'` and `active: false` (unless matching the verified bootstrap admin email `dikacahyo09@gmail.com`). Users can NEVER elevate their own `role` or `active` status.
3. **PII Isolation**: User email addresses reside exclusively in `/userPrivate/{uid}` and are readable only by the document owner or the verified admin.
4. **Document Privacy (`authorizedUids`)**: Every `incomingLetters` and `outgoingLetters` document enforces `request.auth.uid in resource.data.authorizedUids || isBootstrapAdmin()` on `get` and `list`. Pending or unauthorized users cannot list or read documents.
5. **Sequential Numbering Integrity**: `nomorAgenda`, `nomorUrut`, `tahun`, `bulan`, `createdByUid`, and `createdAt` are immutable after creation (`incoming().field == existing().field`).
6. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time`.
7. **Terminal State Locking**: Once `incomingLetters.statusDisposisi == 'Selesai'` or `outgoingLetters.statusSurat == 'Arsip'`, non-admin users cannot mutate the document.
8. **Notification Isolation**: `notifications` can only be listed/read/updated (`isRead`) by `resource.data.recipientUid == request.auth.uid` (or read by bootstrap admin).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Role Escalation**: Non-admin creates `/staffProfiles/{uid}` with `role: "admin", active: true` -> `PERMISSION_DENIED`.
2. **Profile Role Tampering**: Staff updates own `/staffProfiles/{uid}` changing `role` from `"staf_tu"` to `"admin"` -> `PERMISSION_DENIED`.
3. **Shadow Ghost Field Injection**: Creating `/incomingLetters/{id}` with extra field `isApprovedBypass: true` -> `PERMISSION_DENIED`.
4. **Unverified Email Spoofing**: Request with `email: "dikacahyo09@gmail.com"` and `email_verified: false` -> `PERMISSION_DENIED`.
5. **PII Cross-Read**: Staff A attempts `get` or `list` on `/userPrivate/{staffB_uid}` -> `PERMISSION_DENIED`.
6. **Unauthorized Secret Letter Read**: Staff not in `authorizedUids` attempts `get` on a `Rahasia` `/incomingLetters/{id}` -> `PERMISSION_DENIED`.
7. **Blanket List Query Scraping**: Client calls `getDocs(collection(db, 'incomingLetters'))` without `where('authorizedUids', 'array-contains', uid)` -> `PERMISSION_DENIED`.
8. **Resource Exhaustion / ID Poisoning**: Creating `/incomingLetters/{1500_char_id}` or `judulSurat` > 300 chars -> `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: Creating `/outgoingLetters/{id}` with `createdAt` set to a past client date instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
10. **Immutable Agenda Tampering**: Updating `/incomingLetters/{id}` to overwrite `nomorAgenda` or `createdByUid` -> `PERMISSION_DENIED`.
11. **Terminal State Mutation**: Non-admin unit head tries to edit `catatanTindakLanjut` after `statusDisposisi == 'Selesai'` -> `PERMISSION_DENIED`.
12. **Cross-User Notification Tampering**: User A tries to mark User B's `/notifications/{notifId}` as `isRead: true` -> `PERMISSION_DENIED`.
