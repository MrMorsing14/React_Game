import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Canvas, Circle, RadialGradient, Shadow, vec, RoundedRect } from '@shopify/react-native-skia';


const BALL_RADIUS = 20;


export default function StaticScene() {
 const { width, height } = useWindowDimensions();


 const ballX = width / 2;
 const ballY = 300;


 return (
   <View style={{ flex: 1, backgroundColor: '#0a0a1f' }}>
  
     <Canvas style={{ flex: 1 }}>
       {/* Large soft glow layer (behind the ball) */}
       <Circle cx={ballX} cy={ballY} r={BALL_RADIUS * 1.8} color="#00ffff">
         <Shadow dx={0} dy={0} blur={50} color="#00ffff" />
       </Circle>


       {/* Main neon ball on top */}
       <Circle cx={ballX} cy={ballY} r={BALL_RADIUS} color="#00ffff">
         <RadialGradient
           c={vec(ballX, ballY)}
           r={BALL_RADIUS * 1.2}
           colors={['#ffffff', '#00ffff']}
         />
         <Shadow dx={0} dy={0} blur={12} color="#ffffff" />
       </Circle>


       {/* Static ground */}
       <RoundedRect x={0} y={height - 50} width={width} height={60} r={0} color="#ffffff22" />
     </Canvas>
   </View>
 );
}
