// Main user journeys on desktop and phone.
const { BASE, run, check } = require("./harness");

async function pick(page, label, name) {
  const box = page.getByRole("combobox", { name: label, exact: true });
  await box.click();
  await box.fill(name);
  await page.getByRole("option", { name: new RegExp("^" + name) }).click();
}

run(async (page, step) => {
  await step("overview", async () => {
    await page.goto(BASE);
    await page.getByText("Campus locations").first().waitFor();
    await page.locator(".leaflet-marker-icon").first().waitFor();
    check("overview markers", (await page.locator(".leaflet-marker-icon").count()) === 16);
    check("status online", await page.getByText("Campus server online").isVisible());
    await page.waitForTimeout(600);
    await page.screenshot({ path: "1-overview.png", fullPage: true });
    await pick(page, "Start", "Main Entrance");
    await pick(page, "Destination", "Central Junction");
    await page.getByRole("button", { name: "Find Route" }).click();
    await page.waitForURL(/navigation\?source=main_entrance/);
    await page.getByText("180 m").first().waitFor();
    check("dashboard planner runs route", true);
  });

  await step("navigation", async () => {
    await page.goto(BASE + "/navigation");
    await pick(page, "Start", "Boys Hostel");
    await pick(page, "Destination", "Computer Science Lab");
    await page.getByRole("button", { name: "Find Route" }).click();
    await page.getByText("Route found").waitFor();
    await page.waitForTimeout(600);
    await page.screenshot({ path: "2-route.png", fullPage: true });
    const summary = () => page.locator("dl").first().innerText();
    const before = await summary();
    check("route summary", /Distance/.test(before), before.replace(/\n/g, " "));

    await page.getByRole("button", { name: "Swap locations" }).click();
    await page.getByText("Computer Science Lab → Boys Hostel").waitFor();
    check("swap", (await summary()) === before);

    await page.getByRole("button", { name: "Alternative Route" }).click();
    await page.getByRole("heading", { name: "Alternative route" }).waitFor();
    check("alternative longer", (await summary()) !== before, (await summary()).replace(/\n/g, " "));
    await page.getByRole("button", { name: "Show shortest route" }).click();
    await page.getByRole("heading", { name: "Shortest route" }).waitFor();

    // Block a path on the current route and expect a detour.
    await page.getByRole("switch", { name: /Main Ground to Boys Hostel|Boys Hostel to Main Ground/ }).click();
    await page.waitForTimeout(1500);
    const detour = await page.getByRole("status").filter({ hasText: "usual" }).count();
    check("block gives detour notice", detour > 0, `after: ${(await summary()).replace(/\n/g, " ")}`);
    await page.screenshot({ path: "3-blocked.png", fullPage: true });
    await page.getByRole("button", { name: "Reset all paths" }).click();
    await page.getByRole("button", { name: "Reset paths" }).click();
    await page.getByText("All paths reopened.").waitFor();
    await page.waitForTimeout(800);
    check("reset restores route", (await page.getByText("is blocked").count()) === 0);

    await page.getByRole("button", { name: "Clear Route" }).click();
    check("clear", await page.getByText("No route yet").isVisible());

    await page.locator(".leaflet-marker-icon[title='Library']").click();
    check("marker popup", await page.locator(".leaflet-popup").getByText("Library", { exact: true }).first().isVisible());
  });

  await step("visualizer", async () => {
    await page.goto(BASE + "/visualizer");
    await page.getByRole("button", { name: "Step Forward" }).click();
    await page.getByText(/^Step 0 of/).waitFor();
    await page.getByRole("button", { name: "Step Forward" }).click();
    await page.getByText(/^Step 1 of/).waitFor();
    await page.getByRole("button", { name: "Resume" }).click();
    await page.waitForTimeout(2800);
    await page.getByRole("button", { name: "Pause" }).click();
    const paused = await page.getByText(/^Step \d+ of/).innerText();
    await page.waitForTimeout(1600);
    check("pause holds", paused === (await page.getByText(/^Step \d+ of/).innerText()), paused);
    await page.screenshot({ path: "4-visualizer-mid.png", fullPage: true });
    await page.getByLabel("Speed").selectOption("500");
    await page.getByRole("button", { name: "Resume" }).click();
    await page.getByRole("button", { name: "Finished" }).waitFor({ timeout: 30000 });
    check("simulation finishes", true, await page.getByText(/^Step \d+ of/).innerText());
    await page.waitForTimeout(500);
    await page.screenshot({ path: "5-visualizer-end.png", fullPage: true });
    await page.getByRole("button", { name: "Reset" }).click();
    check("reset", await page.getByText("Not started").isVisible());
  });

  await step("locations", async () => {
    await page.goto(BASE + "/locations");
    await page.getByRole("button", { name: "Add location" }).click();
    const dialog = page.locator("dialog");
    await dialog.getByRole("button", { name: "Add location" }).click();
    check("form validation", await dialog.getByText("Name is required.").isVisible());
    await dialog.getByLabel("Name").fill("Auditorium");
    await dialog.getByLabel(/X position/).fill("450");
    await dialog.getByLabel(/Y position/).fill("160");
    await dialog.getByRole("button", { name: "Add path" }).click();
    await dialog.getByLabel("Path 1 destination").selectOption("library");
    await page.screenshot({ path: "6-add-location.png" });
    await dialog.getByRole("button", { name: "Add location" }).click();
    await page.getByText("Auditorium added.").waitFor();
    check("add location", true);

    await page.getByRole("button", { name: "Edit Auditorium" }).click();
    await dialog.getByLabel("Description").fill("Main hall");
    await dialog.getByRole("button", { name: "Save changes" }).click();
    await page.getByText("Auditorium updated.").waitFor();
    check("edit location", true);

    await page.getByRole("button", { name: "Edit Central Junction" }).click();
    await dialog.getByRole("button", { name: "Save changes" }).click();
    await page.getByText("Central Junction updated.").waitFor();
    check("resave with rounded lengths", true);

    await page.getByRole("button", { name: "View Auditorium" }).click();
    check("view details", await dialog.getByText("Main hall").isVisible());
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Delete Auditorium" }).click();
    await dialog.getByRole("button", { name: "Delete location" }).click();
    await page.getByText("Auditorium deleted.").waitFor();
    check("delete location", (await page.getByText("Showing 16 of 16").count()) === 1);
    await page.getByLabel("Filter by category").selectOption("HOSTEL");
    check("filter", await page.getByText("Showing 2 of 16").isVisible());
    await page.getByLabel("Filter by category").selectOption("");
    await page.getByLabel("Search locations").fill("zzz");
    check("empty state", await page.getByText("No locations match").isVisible());
    await page.getByLabel("Search locations").fill("");
    await page.waitForTimeout(5000);
    await page.screenshot({ path: "7-locations.png", fullPage: true });
  });

  await step("about", async () => {
    await page.goto(BASE + "/about");
    await page.getByText("The evaluation function").waitFor();
    await page.screenshot({ path: "8-about.png", fullPage: true });
    check("about", true);
  });

  await step("mobile", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ["/", "/navigation", "/visualizer", "/locations", "/about"]) {
      await page.goto(BASE + path);
      await page.waitForTimeout(1200);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      check(`mobile no overflow ${path}`, overflow <= 0, `(${overflow}px)`);
    }
    await page.goto(BASE + "/navigation?source=main_entrance&destination=cse_lab");
    await page.getByText("Route found").waitFor();
    await page.waitForTimeout(800);
    await page.screenshot({ path: "9-mobile.png" });
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("link", { name: "About Project" }).click();
    await page.waitForURL(/about/);
    check("mobile menu navigates", true);
  });
});
