# Pantry Tracker

Tracks the food a household has on hand and when it expires, so nothing goes to waste.

## Language

**Pantry**:
The single shared collection of everything the household has on hand. One per household; every member sees and edits all of it.
_Avoid_: Inventory, stock

**Item**:
One thing in the Pantry: a name, optional notes, an optional Kind, an optional Location, an optional Expiration Date and an optional Photo. The same product bought with different dates is recorded as separate Items.
_Avoid_: Product, entry, food

**Kind**:
The food group an Item belongs to (meat, cereals…), at most one per Item, picked from a fixed list. An Item with no Kind counts as "other". Shown as "Catégorie" in the UI.
_Avoid_: Category, type, group, aisle

**Location**:
Where in the home an Item is kept: the fridge, the freezer or the cupboard. At most one per Item, picked from a fixed list. An Item with no Location is "Sans emplacement". Shown as "Emplacement" in the UI.
_Avoid_: Place, spot, storage, shelf

**Expiration Date**:
The date after which an Item should not be used. Optional: some Items (salt, spices) have none.
_Avoid_: Best-before, expiry, due date

**Photo**:
An optional picture attached to an Item, at most one per Item. It goes away with its Item.
_Avoid_: Image, picture, attachment

**Expired**:
An Item whose Expiration Date is before today.

**Expiring Soon**:
An Item whose Expiration Date is today or within the next 7 days.
_Avoid_: Almost expired, near expiry
