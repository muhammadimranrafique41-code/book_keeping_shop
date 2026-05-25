"use strict";

/**
 * Demo inventory data — small but realistic dataset for trying the API
 * end-to-end. Categories and suppliers come first so they can be FK
 * targets for the items.
 */
const NOW = new Date();
const OWNER_ID = "00000000-0000-4000-c000-000000000001";

const CATEGORIES = [
  { id: "00000000-0000-4000-d000-000000000001", name: "Stationery" },
  { id: "00000000-0000-4000-d000-000000000002", name: "Books & Journals" },
  { id: "00000000-0000-4000-d000-000000000003", name: "Office Supplies" },
  { id: "00000000-0000-4000-d000-000000000004", name: "Art & Craft" },
  { id: "00000000-0000-4000-d000-000000000005", name: "Tech Accessories" },
  { id: "00000000-0000-4000-d000-000000000006", name: "School Bags" },
];

const SUPPLIERS = [
  { id: "00000000-0000-4000-e000-000000000001", name: "Caldwell Paper Mills",  contact: "Marcus Caldwell", email: "marcus@caldwellpaper.com",  phone: "+1 415 555 0101" },
  { id: "00000000-0000-4000-e000-000000000002", name: "Northstar Publishing",  contact: "Helena Cho",      email: "helena@northstarpub.com",   phone: "+1 212 555 0188" },
  { id: "00000000-0000-4000-e000-000000000003", name: "Pacific Office Goods",  contact: "Rohan Patel",     email: "rohan@pacificoffice.com",  phone: "+1 408 555 0273" },
  { id: "00000000-0000-4000-e000-000000000004", name: "Atelier Pigment Co.",   contact: "Sofia Nakamura",  email: "sofia@atelierpigment.com", phone: "+1 312 555 0921" },
  { id: "00000000-0000-4000-e000-000000000005", name: "Beacon Tech Imports",   contact: "James Okafor",    email: "james@beacontech.com",     phone: "+1 617 555 0456" },
];

const ITEMS = [
  { sku: "NB-A4-80GSM",  name: "Premium A4 Notebook 80gsm",       cat: 1, sup: 1, uom: "unit",  cost: 4.50,  sell: 7.50,  qty: 248, reorder: 50, location: "B-12-C" },
  { sku: "PEN-BLU-005",  name: "Glide-Tip Ballpoint Pen Blue",    cat: 0, sup: 0, uom: "box",   cost: 12.00, sell: 19.99, qty: 32,  reorder: 40, location: "A-04-F" },
  { sku: "JRN-LTH-A5",   name: "Vintage Leather Journal A5",      cat: 1, sup: 1, uom: "unit",  cost: 18.00, sell: 34.50, qty: 76,  reorder: 25, location: "C-08-A" },
  { sku: "STA-RBR-PNK",  name: "Eraser Pink Soft Premium",        cat: 0, sup: 0, uom: "pack",  cost: 1.20,  sell: 2.50,  qty: 5,   reorder: 30, location: "A-02-B" },
  { sku: "PCL-2B-DZ",    name: "Graphite Pencil 2B Dozen",        cat: 0, sup: 0, uom: "dozen", cost: 6.50,  sell: 11.00, qty: 410, reorder: 80, location: "A-01-A" },
  { sku: "PRT-A4-500",   name: "Printer Paper A4 500 Sheet Ream", cat: 2, sup: 2, uom: "ream",  cost: 4.80,  sell: 8.25,  qty: 122, reorder: 40, location: "D-01-A" },
  { sku: "MRK-SET-12",   name: "Watercolor Marker Set 12-Color",  cat: 3, sup: 3, uom: "pack",  cost: 22.00, sell: 39.50, qty: 14,  reorder: 20, location: "E-03-D" },
  { sku: "USB-32G-V3",   name: "USB Flash Drive 32GB v3.0",       cat: 4, sup: 4, uom: "unit",  cost: 8.00,  sell: 14.99, qty: 88,  reorder: 25, location: "F-01-C" },
  { sku: "BAG-BP-NV",    name: "Student Backpack 18L Navy",       cat: 5, sup: 4, uom: "unit",  cost: 28.00, sell: 49.99, qty: 41,  reorder: 15, location: "G-01-A" },
  { sku: "INK-BLK-30",   name: "Refill Ink Bottle Black 30ml",    cat: 0, sup: 0, uom: "unit",  cost: 3.40,  sell: 6.50,  qty: 18,  reorder: 30, location: "A-06-E" },
  { sku: "FLD-MAN-A4",   name: "Manila File Folder A4",           cat: 2, sup: 2, uom: "pack",  cost: 5.20,  sell: 9.00,  qty: 196, reorder: 50, location: "D-02-A" },
  { sku: "HBK-CLS-22",   name: "Hardback Classics Anthology",     cat: 1, sup: 1, uom: "unit",  cost: 15.50, sell: 28.00, qty: 64,  reorder: 18, location: "C-12-B" },
];

module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkInsert(
      "categories",
      CATEGORIES.map((c) => ({
        id: c.id,
        name: c.name,
        created_at: NOW,
        updated_at: NOW,
      })),
      { ignoreDuplicates: true },
    );

    await queryInterface.bulkInsert(
      "suppliers",
      SUPPLIERS.map((s) => ({
        id: s.id,
        name: s.name,
        contact_name: s.contact,
        email: s.email,
        phone: s.phone,
        opening_balance: 0,
        current_balance: 0,
        created_by: OWNER_ID,
        created_at: NOW,
        updated_at: NOW,
      })),
      { ignoreDuplicates: true },
    );

    await queryInterface.bulkInsert(
      "inventory_items",
      ITEMS.map((i, idx) => ({
        id: `00000000-0000-4000-f000-${String(idx + 1).padStart(12, "0")}`,
        sku: i.sku,
        name: i.name,
        category_id: CATEGORIES[i.cat].id,
        supplier_id: SUPPLIERS[i.sup].id,
        uom: i.uom,
        cost_price: i.cost,
        selling_price: i.sell,
        quantity_on_hand: i.qty,
        reorder_level: i.reorder,
        reorder_quantity: i.reorder * 2,
        status: "active",
        tax_rate: 17,
        location_code: i.location,
        version: 0,
        created_by: OWNER_ID,
        created_at: NOW,
        updated_at: NOW,
      })),
      { ignoreDuplicates: true },
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("inventory_items", {
      sku: ITEMS.map((i) => i.sku),
    });
    await queryInterface.bulkDelete("suppliers", {
      id: SUPPLIERS.map((s) => s.id),
    });
    await queryInterface.bulkDelete("categories", {
      id: CATEGORIES.map((c) => c.id),
    });
  },
};
