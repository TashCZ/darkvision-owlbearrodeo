// Ensure the global OBR object is initialized from the HTML script tag
const OBR = window.OBR;

// The mathematical SkSL Shader code handled by the GPU
const skslShaderCode = `
    uniform vec2 playerPos;    
    uniform float playerDV;    
    uniform vec2 torchPos;     
    uniform float torchRadius; 

    half4 main(float2 coord) {
        half4 texColor = sample(coord);

        float distToPlayer = distance(coord, playerPos);
        float distToTorch = distance(coord, torchPos);

        // Torch takes color priority
        if (distToTorch <= torchRadius) {
            return texColor;
        }

        // Darkvision applies desaturation overlay
        if (distToPlayer <= playerDV) {
            float luma = dot(texColor.rgb, vec3(0.299, 0.587, 0.114));
            return half4(vec3(luma), texColor.a);
        }

        // Default map visibility layer
        return texColor;
    }
`;

OBR.onReady(async () => {
  // Build and register the shader effect layer
  const darkvisionEffect = OBR.buildEffect()
    .id("custom-darkvision-blender")
    .sksl(skslShaderCode)
    .uniforms({
      playerPos:,
      playerDV: 300.0,    
      torchPos:,
      torchRadius: 150.0  
    })
    .build();

  await OBR.scene.effects.add(darkvisionEffect);

  // Tracks movement and pushes map coordinates into the shader matrix automatically
  OBR.scene.items.onChange(async (items) => {
    // Looks on your map for a token named 'Hero' and a token named 'Torch'
    const player = items.find(i => i.layer === "CHARACTER" && i.name === "Hero");
    const torch = items.find(i => i.name === "Torch");
    const grid = await OBR.scene.grid.getScale();

    if (player && torch) {
      await OBR.scene.effects.updateUniforms("custom-darkvision-blender", {
        playerPos: [player.position.x, player.position.y],
        torchPos: [torch.position.x, torch.position.y],
        playerDV: 60 * grid.parsed.multiplier, 
        torchRadius: 30 * grid.parsed.multiplier
      });
    }
  });
});
