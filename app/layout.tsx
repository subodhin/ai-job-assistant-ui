import type { Metadata } from "next";
import { ConfigProvider } from "antd";
import "antd/dist/reset.css";
import "./globals.css";


export const metadata: Metadata = {
  title: "AI Job Assistant",
  description: "Your AI-powered career assistant",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <ConfigProvider
          theme={{
            token: {
              colorPrimary: "#82a9d2",
              colorInfo: "#82a9d2",
              colorBgBase: "#101a29",
              colorBgContainer: "#192639",
              colorBgElevated: "#202f44",
              colorBgLayout: "#101a29",
              colorText: "#e3ebf4",
              colorTextSecondary: "#a6b6c9",
              colorTextTertiary: "#8295ad",
              colorBorder: "#30435b",
              colorBorderSecondary: "#293b52",
              borderRadius: 10,
              controlHeight: 40,
              boxShadow: "0 4px 14px rgb(3 9 18 / 18%)",
              boxShadowSecondary: "0 2px 8px rgb(3 9 18 / 14%)",
            },
            components: {
              Layout: {
                bodyBg: "#101a29",
                headerBg: "#192639",
                siderBg: "#111c2b",
              },
              Menu: {
                darkItemBg: "transparent",
                darkItemSelectedBg: "#293d56",
                darkItemHoverBg: "#1d2c41",
                darkItemColor: "#b5c3d3",
                darkItemSelectedColor: "#edf3fa",
              },
              Card: { colorBgContainer: "#192639" },
              Input: { colorBgContainer: "#142033" },
              Modal: { contentBg: "#192639", headerBg: "#192639" },
              Drawer: { colorBgElevated: "#192639" },
            },
          }}
        >
          {children}
        </ConfigProvider>
      </body>
    </html>
  );
}
