import { Command } from "commander";
import chalk from "chalk";
import { loadProcesses, saveProcesses, BusinessProcesses } from "./storage.js";

function handleError(error: unknown) {
  const msg = error instanceof Error ? error.message : String(error);
  console.error(chalk.red("[plugin-business] " + msg));
}

function parseJson<T = unknown>(value: string, label: string): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    throw new Error(`Invalid JSON provided for ${label}.`);
  }
}

function formatProcesses(processes: BusinessProcesses) {
  return Object.entries(processes).map(([name, process]) => ({
    Process: name,
    Status: process.status,
    Runs: process.runs,
    "Last Run": process.lastRun ?? "never",
    "Updated": process.updatedAt,
  }));
}

export function registerCommands(cli: Command, _options: { prefix: string; plugin: string }) {
  cli
    .command("create <process>")
    .description("Create a new business process")
    .action(async (process) => {
      try {
        const processes = await loadProcesses();
        if (processes[process]) {
          console.log(chalk.yellow(`[plugin-business] Process '${process}' already exists.`));
          return;
        }

        const timestamp = new Date().toISOString();
        processes[process] = {
          data: {},
          status: "idle",
          runs: 0,
          createdAt: timestamp,
          updatedAt: timestamp,
        };

        await saveProcesses(processes);
        console.log(chalk.green(`[plugin-business] Created process '${process}'.`));
      } catch (err) {
        handleError(err);
      }
    });

  cli
    .command("list")
    .description("List all business processes")
    .action(async () => {
      try {
        const processes = await loadProcesses();
        if (!Object.keys(processes).length) {
          console.log(chalk.yellow("[plugin-business] No business processes defined yet."));
          return;
        }

        console.table(formatProcesses(processes));
      } catch (err) {
        handleError(err);
      }
    });

  cli
    .command("update <process> <data>")
    .description("Update a business process")
    .action(async (process, data) => {
      try {
        const processes = await loadProcesses();
        const entry = processes[process];
        if (!entry) {
          console.log(chalk.yellow(`[plugin-business] Process '${process}' does not exist.`));
          return;
        }

        const payload = parseJson<Record<string, unknown>>(data, "process data");
        entry.data = { ...entry.data, ...payload };
        entry.updatedAt = new Date().toISOString();

        await saveProcesses(processes);
        console.log(chalk.green(`[plugin-business] Updated process '${process}'.`));
      } catch (err) {
        handleError(err);
      }
    });

  cli
    .command("delete <process>")
    .description("Delete a business process")
    .action(async (process) => {
      try {
        const processes = await loadProcesses();
        if (!processes[process]) {
          console.log(chalk.yellow(`[plugin-business] Process '${process}' was not found.`));
          return;
        }

        delete processes[process];
        await saveProcesses(processes);
        console.log(chalk.green(`[plugin-business] Deleted process '${process}'.`));
      } catch (err) {
        handleError(err);
      }
    });

  cli
    .command("run <process>")
    .description("Run a business process")
    .action(async (process) => {
      try {
        const processes = await loadProcesses();
        const entry = processes[process];
        if (!entry) {
          console.log(chalk.yellow(`[plugin-business] Process '${process}' does not exist.`));
          return;
        }

        const timestamp = new Date().toISOString();
        entry.status = "completed";
        entry.runs += 1;
        entry.lastRun = timestamp;
        entry.updatedAt = timestamp;

        await saveProcesses(processes);
        console.log(chalk.green(`[plugin-business] Ran process '${process}'.`));
      } catch (err) {
        handleError(err);
      }
    });

  cli
    .command("analyze <process>")
    .description("Analyze a business process")
    .action(async (process) => {
      try {
        const processes = await loadProcesses();
        const entry = processes[process];
        if (!entry) {
          console.log(chalk.yellow(`[plugin-business] Process '${process}' does not exist.`));
          return;
        }

        const metrics = Object.keys(entry.data).length;
        const insight =
          metrics > 0
            ? `Process '${process}' has ${metrics} configured metric${metrics === 1 ? "" : "s"}.`
            : `No metrics configured for '${process}' yet.`;

        console.log(chalk.green(`[plugin-business] Analysis result for '${process}':`));
        console.log(chalk.cyanBright(insight));
      } catch (err) {
        handleError(err);
      }
    });

  cli
    .command("optimize <process>")
    .description("Optimize a business process")
    .action(async (process) => {
      try {
        const processes = await loadProcesses();
        const entry = processes[process];
        if (!entry) {
          console.log(chalk.yellow(`[plugin-business] Process '${process}' does not exist.`));
          return;
        }

        const stability = Math.min(100, entry.runs * 10);
        const suggestion =
          entry.runs < 3
            ? "Run the process more to gather baseline metrics."
            : "Leverage automation to reduce manual steps.";

        console.log(chalk.green(`[plugin-business] Optimization suggestion for '${process}':`));
        console.log(chalk.cyanBright(`Stability: ${stability}%`));
        console.log(chalk.cyanBright(suggestion));
      } catch (err) {
        handleError(err);
      }
    });
}
