import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";

/** Sign in (/login) and create account (/signup). */
export class AuthPage extends BasePage {
  protected path = "/login";
  readonly email: Locator;
  readonly password: Locator;
  readonly name: Locator;

  constructor(page: Page) {
    super(page);
    this.email = page.getByLabel("Email");
    this.password = page.getByLabel("Password");
    this.name = page.getByLabel("Your name");
  }

  async signIn(email: string, password: string, next?: string) {
    await this.page.goto(`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`);
    await this.email.fill(email);
    await this.password.fill(password);
    await this.page.getByRole("button", { name: "Sign in" }).click();
  }

  async signUp(name: string, email: string, password: string, next?: string) {
    await this.page.goto(`/signup${next ? `?next=${encodeURIComponent(next)}` : ""}`);
    await this.name.fill(name);
    await this.email.fill(email);
    await this.password.fill(password);
    await this.page.getByRole("button", { name: "Create account" }).click();
  }

  formError() {
    return this.page.getByRole("alert").filter({ hasText: /\w/ }).filter({ hasNotText: /^$/ }).first();
  }
}
