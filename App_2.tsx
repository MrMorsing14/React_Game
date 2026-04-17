import React, { useEffect, useRef } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Canvas, Circle, RadialGradient, Shadow, vec, RoundedRect } from '@shopify/react-native-skia';
import { useSharedValue, useFrameCallback, runOnJS, useDerivedValue } from 'react-native-reanimated';
import Matter from 'matter-js';


const BALL_RADIUS = 20;
const GRAVITY = 0.8;


export default function FallingBall() {
 const { width, height } = useWindowDimensions();


 const ballY = useSharedValue(150);
 const ballCenter = useDerivedValue(() => vec(width / 2, ballY.value));


 const engineRef = useRef<Matter.Engine | null>(null);
 const ballRef = useRef<Matter.Body | null>(null);


 useEffect(() => {
   const engine = Matter.Engine.create();
   engine.gravity.y = GRAVITY;


   const ball = Matter.Bodies.circle(width / 2, 150, BALL_RADIUS);
   const floor = Matter.Bodies.rectangle(width / 2, height - 40, width * 1.5, 80, { isStatic: true });


   Matter.Composite.add(engine.world, [ball, floor]);


   engineRef.current = engine;
   ballRef.current = ball;


   return () => Matter.Engine.clear(engine);
 }, [width, height]);


 const updatePhysics = () => {
   if (!engineRef.current || !ballRef.current) return;
   Matter.Engine.update(engineRef.current, 16);
   ballY.value = ballRef.current.position.y;
 };


 useFrameCallback(() => {
   'worklet';
   runOnJS(updatePhysics)();
 });


 return (
   <View style={{ flex: 1, backgroundColor: '#0a0a1f' }}>
     <Canvas style={{ flex: 1 }}>
       {/* Large soft glow layer (behind the ball) */}
       <Circle cx={width / 2} cy={ballY} r={BALL_RADIUS * 1.8} color="#00ffff">
         <Shadow dx={0} dy={0} blur={50} color="#00ffff" />
       </Circle>


       {/* Main neon ball on top */}
       <Circle cx={width / 2} cy={ballY} r={BALL_RADIUS} color="#00ffff">
         <RadialGradient
           c={ballCenter}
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
