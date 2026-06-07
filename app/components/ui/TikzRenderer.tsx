const TikzRenderer = ({ tikzCode }: { tikzCode: string }) => {
  // We wrap the TikZ code inside a complete, isolated HTML document
  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <link rel="stylesheet" type="text/css" href="https://tikzjax.com/v1/fonts.css">
        <script src="https://tikzjax.com/v1/tikzjax.js"></script>
        <style>
          /* Center the SVG and remove default margins */
          body {
            margin: 0;
            display: flex;
            justify-content: center;
            align-items: center;
            overflow: hidden;
          }
        </style>
      </head>
      <body>
        <script type="text/tikz">
          ${tikzCode}
        </script>
      </body>
    </html>
  `;

  return (
    <iframe
      srcDoc={htmlContent}
      title="TikZ Graphic"
      sandbox="allow-scripts" // Security best practice: allows WASM/scripts but restricts other iframe behaviors
      style={{
        width: '100%',
        height: '300px', // Adjust this based on your graphic size
        border: 'none',
      }}
    />
  );
};

export default TikzRenderer;