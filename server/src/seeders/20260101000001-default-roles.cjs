"use strict";

/**
 * Seeds the four canonical roles and the matching demo users.
 * Permission JSON encodes the full Section 8.3 capability matrix so the
 * data is self-documenting and ready for any future permission-aware UI.
 *
 * Demo password is "demo" — bcrypt rounds 4 (fast) — only for development.
 */
const SYSTEM_ROLES = {
  OWNER:   "00000000-0000-4000-b000-000000000001",
  MANAGER: "00000000-0000-4000-b000-000000000002",
  CASHIER: "00000000-0000-4000-b000-000000000003",
  AUDITOR: "00000000-0000-4000-b000-000000000004",
};

// bcrypt hash of "demo" using rounds=4. Generated once and pinned so the
// seeder is deterministic and doesn't drag bcryptjs into runtime cost.
const DEMO_HASH = "$2a$04$/vRNNcCUUsUBgWbKXs78o.Y/HDFhjOqLwhlD.ULRkuqESqQ6SxR.W";

const NOW = new Date();

const ROLES = [
  {
    id: SYSTEM_ROLES.OWNER,
    name: "owner",
    description: "Full system access including user management and ledger journals",
    permissions: {
      "items:write": true,
      "items:delete": true,
      "stock:adjust": true,
      "txn:create": true,
      "txn:confirm": true,
      "txn:void": true,
      "ledger:view": true,
      "ledger:journal": true,
      "users:manage": true,
      "reports:view": true,
    },
  },
  {
    id: SYSTEM_ROLES.MANAGER,
    name: "manager",
    description: "Day-to-day operations: inventory, transactions, ledger view",
    permissions: {
      "items:write": true,
      "items:delete": false,
      "stock:adjust": true,
      "txn:create": true,
      "txn:confirm": true,
      "txn:void": false,
      "ledger:view": true,
      "ledger:journal": false,
      "users:manage": false,
      "reports:view": true,
    },
  },
  {
    id: SYSTEM_ROLES.CASHIER,
    name: "cashier",
    description: "Front-desk sales — can create draft transactions only",
    permissions: {
      "items:write": false,
      "items:delete": false,
      "stock:adjust": false,
      "txn:create": true,
      "txn:confirm": false,
      "txn:void": false,
      "ledger:view": false,
      "ledger:journal": false,
      "users:manage": false,
      "reports:view": false,
    },
  },
  {
    id: SYSTEM_ROLES.AUDITOR,
    name: "auditor",
    description: "Read-only access to ledger and reports for auditing",
    permissions: {
      "items:write": false,
      "items:delete": false,
      "stock:adjust": false,
      "txn:create": false,
      "txn:confirm": false,
      "txn:void": false,
      "ledger:view": true,
      "ledger:journal": false,
      "users:manage": false,
      "reports:view": true,
    },
  },
];

const USERS = [
  {
    id: "00000000-0000-4000-c000-000000000001",
    username: "owner",
    email: "alex.morgan@bks.shop",
    full_name: "Alex Morgan",
    phone: "+1 415 555 0001",
    role: "owner",
  },
  {
    id: "00000000-0000-4000-c000-000000000002",
    username: "manager",
    email: "priya.shah@bks.shop",
    full_name: "Priya Shah",
    phone: "+1 415 555 0002",
    role: "manager",
  },
  {
    id: "00000000-0000-4000-c000-000000000003",
    username: "cashier",
    email: "diego.rivera@bks.shop",
    full_name: "Diego Rivera",
    phone: "+1 415 555 0003",
    role: "cashier",
  },
  {
    id: "00000000-0000-4000-c000-000000000004",
    username: "auditor",
    email: "naomi.osei@bks.shop",
    full_name: "Naomi Osei",
    phone: "+1 415 555 0004",
    role: "auditor",
  },
];

module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkInsert(
      "roles",
      ROLES.map((r) => ({
        id: r.id,
        name: r.name,
        description: r.description,
        permissions: JSON.stringify(r.permissions),
        created_at: NOW,
        updated_at: NOW,
      })),
      { ignoreDuplicates: true },
    );

    await queryInterface.bulkInsert(
      "users",
      USERS.map((u) => ({
        id: u.id,
        username: u.username,
        email: u.email,
        password_hash: DEMO_HASH,
        full_name: u.full_name,
        phone: u.phone,
        status: "active",
        created_at: NOW,
        updated_at: NOW,
      })),
      { ignoreDuplicates: true },
    );

    const roleIdByName = Object.fromEntries(ROLES.map((r) => [r.name, r.id]));
    await queryInterface.bulkInsert(
      "user_roles",
      USERS.map((u) => ({
        user_id: u.id,
        role_id: roleIdByName[u.role],
        assigned_at: NOW,
      })),
      { ignoreDuplicates: true },
    );
  },

  async down(queryInterface) {
    const userIds = USERS.map((u) => u.id);
    const roleIds = ROLES.map((r) => r.id);
    await queryInterface.bulkDelete("user_roles", { user_id: userIds });
    await queryInterface.bulkDelete("users", { id: userIds });
    await queryInterface.bulkDelete("roles", { id: roleIds });
  },
};
