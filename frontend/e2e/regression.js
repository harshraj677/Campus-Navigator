// Checks for defects found in the readiness audit, error states and tablet layouts.
const { BASE, API, run, check, post, deleteLocation } = require("./harness");

run(async (page, step) => {
  await step("location box", async () => {
    await page.goto(BASE + "/navigation");
    const box = page.getByRole("combobox", { name: "Start", exact: true });
    await box.click();
    await box.fill("Library");
    await box.press("Enter");
    await page.keyboard.type("Can");
    const options = await page.getByRole("option").allInnerTexts();
    check("typing after a choice starts a new search", options.join() === "Canteen", options.join());
  });

  await step("map popup", async () => {
    await page.goto(BASE + "/navigation?source=main_entrance&destination=central_junction");
    await page.getByText("Route found").waitFor();
    await page.waitForTimeout(500);
    const box = (name) => page.locator(`.leaflet-marker-icon[title='${name}']`).boundingBox();
    const a = await box("Administrative Block");
    const b = await box("Central Junction");
    await page.mouse.click((a.x + b.x) / 2 + 15, (a.y + b.y) / 2 + 15);
    await page.locator(".leaflet-popup").getByRole("button", { name: "Block path" }).click();
    await page.getByText("is blocked").waitFor();
    check("a path can be blocked from the map", true);
    await post("/api/paths/reset");
  });

  await step("sidebar", async () => {
    await page.goto(BASE);
    await page.getByRole("button", { name: "Collapse sidebar" }).click();
    await page.waitForTimeout(400);
    check("sidebar collapses", (await page.locator("aside").boundingBox()).width < 100);
  });

  await step("error and loading states", async () => {
    await page.route(API + "/**", (route) => route.abort());
    for (const path of ["/", "/navigation", "/locations", "/visualizer"]) {
      await page.goto(BASE + path);
      await page.getByRole("button", { name: "Try again" }).waitFor();
      check(`server unreachable shows retry on ${path}`, true);
    }
    await page.unroute(API + "/**");
    await page.getByRole("button", { name: "Try again" }).click();
    await page.getByRole("button", { name: "Start Simulation" }).waitFor();
    check("retry recovers", true);

    await page.route(API + "/api/graph", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.continue();
    });
    await page.goto(BASE + "/locations");
    check("loading state", await page.getByRole("status").filter({ hasText: "Loading campus data" }).isVisible());
    await page.getByLabel("Search locations").waitFor();
    await page.unroute(API + "/api/graph");
  });

  await step("unreachable destination", async () => {
    await post("/api/paths/block", { pathId: "cse_lab--sports_complex" });
    await post("/api/paths/block", { pathId: "main_ground--sports_complex" });
    await page.goto(BASE + "/navigation?source=library&destination=sports_complex");
    await page.getByText("No route", { exact: true }).waitFor();
    check("navigation explains that there is no route", true);
    await page.goto(BASE + "/visualizer?source=library&destination=sports_complex");
    await page.getByRole("button", { name: "Start Simulation" }).click();
    await page.getByLabel("Speed").selectOption("500");
    await page.getByRole("button", { name: "Finished" }).waitFor({ timeout: 30000 });
    check("visualizer ends with an empty queue", await page.getByText("priority queue is empty").isVisible());
    await post("/api/paths/reset");
  });

  await step("markup in names", async () => {
    const { location } = await post("/api/locations", {
      name: "<img src=x onerror=alert(1)>", category: "FACILITY", x: 300, y: 260,
    });
    await page.goto(BASE + "/navigation");
    await page.waitForTimeout(1500);
    check("markup in a name is shown as text", (await page.locator("img[src=x]").count()) === 0);
    await deleteLocation(location.id);
  });

  await step("missing preselected location", async () => {
    await page.route(API + "/api/graph", async (route) => {
      const response = await route.fetch();
      const graph = await response.json();
      graph.locations = graph.locations.filter((l) => l.id !== "boys_hostel");
      graph.paths = graph.paths.filter((p) => p.from !== "boys_hostel" && p.to !== "boys_hostel");
      await route.fulfill({ response, json: graph });
    });
    await page.goto(BASE + "/visualizer");
    await page.getByRole("button", { name: "Start Simulation" }).waitFor();
    check("simulation cannot start without a start location",
      await page.getByRole("button", { name: "Start Simulation" }).isDisabled());
    await page.unroute(API + "/api/graph");
  });

  await step("phone menu", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(BASE);
    const open = page.getByRole("button", { name: "Open menu" });
    const close = page.getByRole("button", { name: "Close menu" });
    await open.click();
    await page.getByRole("link", { name: "Overview" }).click();
    await page.waitForTimeout(500);
    check("tapping the current page closes the menu", !(await close.isVisible()));
    await open.click();
    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);
    check("Escape closes the menu", !(await close.isVisible()));
    check("server status has text for screen readers",
      (await page.locator("header [role=status]").textContent()).includes("Campus server"));
    await page.goto(BASE + "/navigation");
    await page.locator(".leaflet-marker-icon").first().waitFor();
    check("narrow map hides colliding labels", !(await page.locator(".map-label").first().isVisible()));
  });

  for (const [width, height] of [[768, 1024], [1024, 768]]) {
    await step(`tablet ${width}`, async () => {
      await page.setViewportSize({ width, height });
      for (const path of ["/", "/navigation", "/locations", "/visualizer", "/about"]) {
        await page.goto(BASE + path);
        await page.waitForTimeout(1500);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        check(`${width}px ${path} has no sideways scroll`, overflow <= 0);
        await page.screenshot({ path: `tablet-${width}${path.replace("/", "-")}.png`, fullPage: true });
      }
    });
  }
});
