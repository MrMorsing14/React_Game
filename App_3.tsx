import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Canvas, Circle, RadialGradient, Shadow, vec, RoundedRect } from '@shopify/react-native-skia';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSharedValue, useFrameCallback, runOnJS, useDerivedValue } from 'react-native-reanimated';
import Matter from 'matter-js';


const BALL_RADIUS = 20;
const GRAVITY = 0.8;
const BOOST = -18;


export default function MinimalFlappyDemo() {
 const { width, height } = useWindowDimensions();
 const [gameOver, setGameOver] = useState(false);


 const ballY = useSharedValue(150);
 const ballCenter = useDerivedValue(() => vec(width / 2, ballY.value));


 const engineRef = useRef<Matter.Engine | null>(null);
 const ballRef = useRef<Matter.Body | null>(null);
 const isGameOverRef = useRef(false);


 useEffect(() => {
   isGameOverRef.current = false;
   setGameOver(false);


   const engine = Matter.Engine.create();
   engine.gravity.y = GRAVITY;


   const ball = Matter.Bodies.circle(width / 2, 150, BALL_RADIUS);


   const floor = Matter.Bodies.rectangle(width / 2, height - 40, width * 1.5, 80, { isStatic: true });


   Matter.Composite.add(engine.world, [ball, floor]);


   Matter.Events.on(engine, 'collisionStart', (event) => {
     if (isGameOverRef.current) return;
     for (const pair of event.pairs) {
       if ((pair.bodyA === ball && pair.bodyB === floor) ||
           (pair.bodyB === ball && pair.bodyA === floor)) {
         isGameOverRef.current = true;
         runOnJS(setGameOver)(true);
       }
     }
   });


   engineRef.current = engine;
   ballRef.current = ball;
   Matter.Body.setVelocity(ball, { x: 0, y: -6 });


   return () => Matter.Engine.clear(engine);
 }, [width, height]);


 const updatePhysics = () => {
   if (!engineRef.current || !ballRef.current || isGameOverRef.current) return;


   Matter.Engine.update(engineRef.current, 16);


   ballY.value = ballRef.current.position.y;
 };


 useFrameCallback(() => {
   'worklet';
   runOnJS(updatePhysics)();
 });


 const handleTap = () => {
   if (isGameOverRef.current) {
     setGameOver(false);
     isGameOverRef.current = false;
     ballY.value = 150;
     if (ballRef.current) {
       Matter.Body.setPosition(ballRef.current, { x: width / 2, y: 150 });
       Matter.Body.setVelocity(ballRef.current, { x: 0, y: -6 });
     }
     return;
   }


   if (ballRef.current) {
     Matter.Body.setVelocity(ballRef.current, { x: 0, y: BOOST });
   }
 };


 const tap = Gesture.Tap().onEnd(runOnJS(handleTap));


 return (
   <GestureHandlerRootView style={{ flex: 1 }}>
     <GestureDetector gesture={tap}>
       <View style={{ flex: 1, backgroundColor: '#0a0a1f' }}>
         <Canvas style={StyleSheet.absoluteFill}>
           {/* 1. Large soft glow layer (behind the ball) */}
           <Circle
             cx={width / 2}
             cy={ballY}
             r={BALL_RADIUS * 1.8}
             color="#00ffff"
           >
             <Shadow dx={0} dy={0} blur={50} color="#00ffff" />
           </Circle>


           {/* 2. Main neon ball on top */}
           <Circle cx={width / 2} cy={ballY} r={BALL_RADIUS} color="#00ffff">
             <RadialGradient
               c={ballCenter}
               r={BALL_RADIUS * 1.2}
               colors={['#ffffff', '#00ffff']}
             />
             <Shadow dx={0} dy={0} blur={12} color="#ffffff" />
           </Circle>


           {/* Clean static ground */}
           <RoundedRect
             x={0}
             y={height - 50}
             width={width}
             height={60}
             r={0}
             color="#ffffff22"
           />
         </Canvas>


         {gameOver && (
           <View style={styles.overlay}>
             <Text style={styles.gameOver}>GAME OVER</Text>
             <Text style={styles.tapHint}>Tap anywhere to restart</Text>
           </View>
         )}
       </View>
     </GestureDetector>
   </GestureHandlerRootView>
 );
}


const styles = StyleSheet.create({
 overlay: {
   ...StyleSheet.absoluteFillObject,
   backgroundColor: 'rgba(10, 10, 31, 0.9)',
   alignItems: 'center',
   justifyContent: 'center',
 },
 gameOver: {
   color: '#00ffff',
   fontSize: 52,
   fontWeight: 'bold',
 },
 tapHint: {
   color: '#ffffff99',
   fontSize: 18,
   marginTop: 16,
 },
});
