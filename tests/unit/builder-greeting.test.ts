import { describe, expect, it } from "vitest";
import { isGreeting } from "../../apps/web/lib/builder-greeting";

describe("builder greeting guard", () => {
  it.each(["hi", "Hi how are you brother", "hi how are you i hope u are well", "Hello, how is it going?"])(
    "treats %s as conversation",
    input => expect(isGreeting(input)).toBe(true),
  );

  it.each(["", "hello world", "hi, plan a migration for the billing database", "hello! how are you? build an onboarding flow"])(
    "does not swallow an objective or unrelated input: %s",
    input => expect(isGreeting(input)).toBe(false),
  );
});
