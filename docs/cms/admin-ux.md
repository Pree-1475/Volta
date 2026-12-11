# Admin UX brief

The checklist the admin panel is built and reviewed against. The owner is a shop owner, not a developer: every screen should
make clear **what it controls on the shop**, **what to do next**, and **whether the change went through**.

## Structure
1. **Sidebar = where things live**, grouped by the owner's job: *Shop* (Products, Categories, Collections, Filters, Reviews),
   *Content* (Pages, Media, Site & Globals), *Customers*, *Settings*. Dashboard and Site Guide sit above the groups.
2. **Top bar = where I am and who I am**: the section path, "View shop", the signed-in person and Sign out. Nothing else.
3. **Page header = what this is**: a title and one line on what it controls. Main actions sit at the right.
4. **Edit screens keep their actions in view**: the Cancel / Delete / Save bar stays pinned while a long form scrolls, and a
   "← Back to <list>" link replaces guessing. Leaving with unsaved changes asks first.

## Forms
5. Group fields into **cards with a heading and one-line purpose** (Basics, Photos, Search engines), not one long column.
6. Short fields sit **two to a row** on wide screens; long text and lists take the full width.
7. **Repeated items collapse** to a one-line summary and open on demand, so a list of ten tiles is ten lines, not ten pages.
8. Every field has a label tied to its control, and a hint where the right answer is not obvious.
9. Errors appear at the top of the form in plain words; successes appear as a short confirmation.

## Honesty
10. **The owner never writes customer content.** Reviews are shown, hidden, featured or deleted, never typed or edited.
11. Anything that could mislead shoppers (prices, discounts, ratings, claims) comes from the owner's real data, not defaults.

## Orientation
12. The dashboard says what needs attention and, until launch, a **"before you launch" checklist** with a button to each fix.
13. Empty screens explain what will appear and how it gets there.
14. The **Site Guide** maps every part of the shop to the screen that controls it. New hard-coded wording becomes a label or a block field.

## Checks (browser)
Every screen loads without errors at 1440 px and at 390 px with no sideways scrolling; every create / edit / delete path works;
keyboard focus is visible; destructive actions confirm.
