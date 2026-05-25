"use client";

import { SYSTEM_USERS, type SystemUser } from "@/lib/mock-data";
import { apiClient, unwrap } from "./axiosClient";

type RoleName = SystemUser["roles"][number];

export interface CreateUserDto {
  username: string;
  email: string;
  fullName: string;
  password: string;
  phone?: string | null;
  roles: RoleName[];
}

interface RawApiUser {
  id: string;
  username: string;
  email: string;
  fullName: string;
  phone?: string | null;
  status: SystemUser["status"];
  lastLoginAt?: string | null;
  roles?: Array<{ id: string; name: RoleName }>;
}

const ROLE_COLORS: Record<RoleName, string> = {
  owner: "#f59e0b",
  manager: "#0ea5e9",
  cashier: "#14b8a6",
  auditor: "#a78bfa",
};

const DEMO_MODE = !process.env.NEXT_PUBLIC_API_URL;

function formatLastLogin(iso?: string | null): string {
  if (!iso) return "Never";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return `${dd}-${mm}-${yyyy} ${hh}:${mi}`;
}

function normalize(raw: RawApiUser): SystemUser {
  const roles = (raw.roles ?? []).map((r) => r.name);
  const primary = roles[0] ?? "cashier";
  return {
    id: raw.id,
    fullName: raw.fullName,
    username: raw.username,
    email: raw.email,
    roles: roles.length > 0 ? roles : ["cashier"],
    status: raw.status ?? "active",
    lastLogin: formatLastLogin(raw.lastLoginAt),
    avatarColor: ROLE_COLORS[primary] ?? "#f59e0b",
  };
}

export const userApi = {
  async list(): Promise<SystemUser[]> {
    if (DEMO_MODE) return [...SYSTEM_USERS];
    const { data } = await unwrap<RawApiUser[]>(apiClient.get("/users"));
    return data.map(normalize);
  },

  async create(dto: CreateUserDto): Promise<SystemUser> {
    if (DEMO_MODE) {
      // Reject duplicates so demo mode behaves like the API.
      if (
        SYSTEM_USERS.some(
          (u) =>
            u.username.toLowerCase() === dto.username.toLowerCase() ||
            u.email.toLowerCase() === dto.email.toLowerCase(),
        )
      ) {
        throw new Error("A user with that username or email already exists.");
      }
      const created: SystemUser = {
        id: `u-demo-${Date.now()}`,
        fullName: dto.fullName,
        username: dto.username,
        email: dto.email,
        roles: dto.roles,
        status: "active",
        lastLogin: "Never",
        avatarColor: ROLE_COLORS[dto.roles[0]] ?? "#f59e0b",
      };
      SYSTEM_USERS.unshift(created);
      return created;
    }

    const { data } = await unwrap<RawApiUser>(apiClient.post("/users", dto));
    return normalize(data);
  },
};
