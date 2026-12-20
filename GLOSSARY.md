# Pantry Tracker

Tracks the food a household has on hand, how long it has been stored and when it expires, so nothing goes to waste.

## Language

**Pantry**:
The single shared collection of everything the household has on hand. One per household; every member sees and edits all of it.
_Avoid_: Inventory, stock

**Item**:
One thing in the Pantry: a name, optional notes, an optional Kind, a Location, a Quantity, a Stored Date, an optional Expiration Date, an optional Opened Date and an optional Photo. The same product bought with different dates is recorded as separate Items.
_Avoid_: Product, entry, food

**Quantity**:
How many identical units an Item holds, as a whole number of at least 1. All units of an Item share its dates. Partial amounts ("half a bag") are not tracked. Shown as "Quantité" in the UI.
_Avoid_: Count, amount, stock

**Kind**:
The food group an Item belongs to (meat, cereals…), at most one per Item, picked from a fixed list. An Item with no Kind counts as "other". Shown as "Catégorie" in the UI.
_Avoid_: Category, type, group, aisle

**Location**:
Where in the home an Item is kept: the fridge, the freezer or the cupboard. Exactly one per Item, picked from a fixed list. The cupboard covers anywhere at room temperature (counter, fruit bowl, basket). Shown as "Emplacement" in the UI.
_Avoid_: Place, spot, storage, shelf

**Stored Date**:
The day an Item went into its current Location, telling how long it has been there. Moving the Item to another Location (e.g. freezer to fridge to thaw) starts a new Stored Date. Shown as "Rangé le" in the UI.
_Avoid_: Added date, created date, prepared date

**Expiration Date**:
The date after which an Item should not be used. Optional: some Items (salt, spices) have none. Not necessarily the printed date: Opening an Item can bring it earlier.
_Avoid_: Best-before, expiry, due date

**Opening**:
Marking an Item as opened. The household picks how many days it keeps once open; its Expiration Date becomes that many days from the Opened Date, unless the existing one comes sooner. Opening an Item with a Quantity above 1 opens a single unit: that unit becomes a new Item with a Quantity of 1, and the rest stays sealed.
_Avoid_: Unsealing, starting

**Using**:
Taking one unit out of an Item: its Quantity goes down by 1, and using the last unit removes the Item and its Photo for good, with no history kept. Shown as "Utiliser" in the UI. Removing an Item any other way is deleting it, for mistakes and things thrown out.
_Avoid_: Consuming, decrementing

**Opened Date**:
The day an Item was opened. Optional: an Item without one is still sealed. Shown as "Ouvert le" in the UI.
_Avoid_: Open date, opened flag

**Photo**:
An optional picture attached to an Item, at most one per Item. It goes away with its Item.
_Avoid_: Image, picture, attachment

**Search**:
Narrowing the Pantry list to the Items whose name or notes contain the typed text, ignoring case and accents, or its French or English translation from a built-in food word list. Combines with the Kind filter and keeps the list's sections and order. Shown as "Rechercher" in the UI.
_Avoid_: Find, lookup, query

**Expired**:
An Item whose Expiration Date is before today.

**Expiring Soon**:
An Item whose Expiration Date is today or within the next 7 days.
_Avoid_: Almost expired, near expiry

**Freshness**:
How much time an Item has left before its Expiration Date, shown as a gauge: full at 30 or more days left, empty on the Expiration Date. Items without an Expiration Date have none. Shown as "Fraîcheur" in the UI.
_Avoid_: Shelf life, thermometer

**Expiration Reminder**:
The daily phone notification listing the Items that enter Expiring Soon that day (Expiration Date 7 days away) or reach their Expiration Date. Sent to every device that turned it on; skipped on days with nothing to list.
_Avoid_: Alert, push, notification
