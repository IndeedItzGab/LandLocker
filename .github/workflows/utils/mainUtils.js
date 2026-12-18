import fs from "fs";
import { readFile } from "fs/promises";
import FormData from "form-data";
import path from "path";

// <@&${process.env.ROLE}>
const changelog = fs.readFileSync("CHANGELOG.md", "utf8");

(async () => {
  const curseForgeFileID = await curseforgeUpload();
  console.log(curseForgeFileID)
  const content = `
# ${process.env.PROJECT_NAME} V${process.env.VERSION}
${changelog}

### Download Section
- <:Github:1393587335979073698> [Github](${process.env.GITHUB_RELEASE})
- <:CurseForge:1377993483800940584> [CurseForge](https://www.curseforge.com/minecraft-bedrock/scripts/${process.env.PROJECT_NAME}/files/${curseForgeFileID})

-# You may need to wait for CurseForge to upload the file in order for you to download it. Therefore, you can either wait for the file in curseforge or download it directly from Github.`;

  const res = await fetch(process.env.DISCORD_WEBHOOK + `?thread_id=${process.env.THREAD_ID}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      content,
      username: "Changes Logger",
      avatar_url: "https://cdn.discordapp.com/attachments/1388361920696029265/1393812849880469595/Change_Logger.png?ex=687488df&is=6873375f&hm=8e241886a7643c7928c7d02bf93aec07343e233d19f141cb20b5f051fc2285c5&",
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Discord webhook failed: ${text}`);
  }
})();

async function curseforgeUpload() {
  const form = new FormData();
  const filePath = path.resolve(process.env.FILE_NAME);

  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }

  const file = await readFile(filePath);

  form.append("file", new Blob([file]), path.basename(filePath));
  form.append("metadata", JSON.stringify({
    changelog,
    changelogType: "markdown",
    gameVersion: [],
    releaseType: "release",
  }));

  const res = await fetch(`https://minecraft-bedrock.curseforge.com/api/projects/${process.env.CURSEFORGE_PROJECT_ID}/upload-file`,
    {
      method: "POST",
      headers: {
        "X-Api-Token": process.env.CURSEFORGE_TOKEN,
      },
      body: form,
    }
  );

  const responseText = await res.text();

  console.log("CurseForge Status:", res.status);
  console.log("CurseForge Response:", responseText);

  if (!res.ok)
    throw new Error(`CurseForge upload failed (${res.status}): ${responseText}`);
  

  let data;

  try {
    data = JSON.parse(responseText);
  } catch {
    throw new Error(`Invalid JSON response: ${responseText}`);
  }

  if (!data.id)
    throw new Error(`CurseForge response does not contain an ID: ${responseText}`);
  

  return data.id;
}
