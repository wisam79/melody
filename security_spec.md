# Security Spec

## 1. Data Invariants
- A product requires a name, description, price, imageUrl, stock, and createdAt.
- An order requires customerName, phoneNumber, governorate, totalPrice, status, items, and createdAt.
- Only the Admin (wisamsamir78@gmail.com) can create, update, or delete Products.
- Anyone can read/list Products.
- Anyone can create Orders (checkout). Only Admins can list and update Orders.
- Orders have `status` which can only be updated by the Admin.

## 2. Dirty Dozen Payloads
1. Product without name
2. Product with negative price
3. Product with too long a name (101+ chars)
4. Order without items
5. Order with negative totalPrice
6. Order with invalid status (e.g. 'junk')
7. Order with missing governorate
8. Admin trying to update Product with wrong keys (e.g. adding ghost fields)
9. Non-admin trying to update Product
10. Non-admin trying to delete Product
11. Non-admin trying to update Order
12. Identity Masking (setting someone else's uid) - N/A for this simple layout without Users collection.
