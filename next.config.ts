import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["amqplib", "nodemailer"],
};

export default nextConfig;
