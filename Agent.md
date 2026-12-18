# Open Aziz Ebrahimi’s website locally

Use this guide when asked to preview the site on a new computer. Run the commands from the project root, the folder containing `package.json`, `package-lock.json`, `next.config.ts`, `src/`, `content/`, and `public/`.

## Respect the user's privacy

- Obtain permission before accessing the local system. Stay inside the authorized project folder and do not inspect private files or metadata.
- Keep the preview on `127.0.0.1`. Do not publish the site or change its source files to open it.

## Set up a fresh copy

1. Transfer the project source, content, assets, configuration, and lockfile. Leave behind `node_modules/`, `.next/`, and `out/`. The new computer will generate its own dependencies and build files.
2. Use a standalone installation of Node.js 22.x with npm. Node.js 22.16.0 worked for this project. If Node.js or npm is missing, obtain permission to install it from [Node.js](https://nodejs.org/en/download). Open a new terminal in the project root and check both commands.

   ```sh
   node --version
   npm --version
   ```

3. Install the locked dependencies. This step needs network access on a fresh computer. Run it once, then repeat if the lockfile changes. It replaces the existing `node_modules/` directory.

   ```sh
   npm ci --ignore-scripts --no-audit --no-fund
   ```

## Start and open the preview

Run the following command from the project root on macOS, Linux, or Windows. It uses the project's installed Next.js and its Webpack configuration.

```sh
node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port 3000
```

1. Leave the server running. Wait for Next.js to print `Ready`.
2. Open [http://127.0.0.1:3000/](http://127.0.0.1:3000/) in the in-app browser if available, or in the user's browser. The first visit compiles the page.
3. Verify that **Aziz Ebrahimi** and **Research Interests** appear on the homepage. A running server alone does not confirm the page compiled.
4. Leave the preview visible and give the user the working URL. To stop the server when requested, press `Ctrl+C` in its terminal.

For later visits, reuse an already running preview or repeat just the start command.

## Troubleshooting

- **Port 3000 is busy.** If the existing preview is already this website, reuse it. Otherwise, change the command to `--port 3001` and open [http://127.0.0.1:3001/](http://127.0.0.1:3001/). Leave unrelated processes running.
- **CSS build error or missing Lightning CSS, Tailwind, or SWC binary.** The project's `npm run dev` script enables Turbopack. The Webpack command above worked on the original Mac after Turbopack failed to compile CSS. Use a standalone Node.js terminal so child processes also use that installation. If dependencies came from another computer, rerun the install command on this computer and restart the preview.
- **Network or local port access denied.** Request only the permission needed to download dependencies or bind the loopback port. If access remains blocked, tell the user which step failed.
