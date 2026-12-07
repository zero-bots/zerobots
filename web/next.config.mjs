/** @type {import('next').NextConfig} */
export default {
  async headers() {
    return [{ source: "/:file(skill.md|llms.txt|agent.json)", headers: [{ key: "access-control-allow-origin", value: "*" }, { key: "content-type", value: "text/plain; charset=utf-8" }] }];
  },
};
