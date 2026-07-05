export const metadata = {
  title: "Reelforge — turn a story into a reel",
  description: "Free AI tool that turns a written story into a narrated vertical video reel."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "'Inter', system-ui, sans-serif", background: "#0B0D10", color: "#F2F0EA" }}>
        {children}
      </body>
    </html>
  );
}
