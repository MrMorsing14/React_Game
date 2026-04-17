import React, { useEffect, useRef, useState, useMemo } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Canvas, Circle, Path, Shadow, Group, Skia } from '@shopify/react-native-skia';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSharedValue, useDerivedValue } from 'react-native-reanimated';
import Matter from 'matter-js';

const HIT_W = 30;
const HIT_H = 46;
const SPAWN_MS = 1300;

type Rock = { id: number; x: number; y: number; r: number };

export default function AsteroidDodge() {
  const { width, height } = useWindowDimensions();
  const SHIP_Y = height - 110;

  const [rocks, setRocks] = useState<Rock[]>([]);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [gameKey, setGameKey] = useState(0);

  const shipX = useSharedValue(width / 2);
  const shipTransform = useDerivedValue(() => [
    { translateX: shipX.value },
    { translateY: SHIP_Y },
  ]);

  const engineRef = useRef<Matter.Engine | null>(null);
  const shipBodyRef = useRef<Matter.Body | null>(null);
  const isGameOverRef = useRef(false);
  const rockRadii = useRef(new Map<number, number>());

  const shipPath = useMemo(() => {
    const svg =
      `M 0 -27 L -17 24 L 17 24 Z ` +
      `M -17 0 L -30 19 L -17 19 Z ` +
      `M 17 0 L 30 19 L 17 19 Z`;
    return Skia.Path.MakeFromSVGString(svg)!;
  }, []);

  const stars = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        key: i,
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.6 + Math.random() * 1.2,
        opacity: 0.3 + Math.random() * 0.7,
      })),
    [width, height],
  );

  useEffect(() => {
    isGameOverRef.current = false;
    rockRadii.current.clear();
    shipX.value = width / 2;

    const engine = Matter.Engine.create();
    engine.gravity.y = 0.35;

    const ship = Matter.Bodies.rectangle(width / 2, SHIP_Y, HIT_W, HIT_H, {
      isStatic: true,
      label: 'ship',
      collisionFilter: { category: 0x0002, mask: 0x0001 },
    });
    Matter.Composite.add(engine.world, [ship]);

    Matter.Events.on(engine, 'collisionStart', (event) => {
      if (isGameOverRef.current) return;
      for (const pair of event.pairs) {
        if (pair.bodyA.label === 'ship' || pair.bodyB.label === 'ship') {
          isGameOverRef.current = true;
          setGameOver(true);
          break;
        }
      }
    });

    engineRef.current = engine;
    shipBodyRef.current = ship;

    const spawnTimer = setInterval(() => {
      if (isGameOverRef.current || !engineRef.current) return;
      const r = 13 + Math.floor(Math.random() * 13);
      const x = r + Math.random() * (width - r * 2);
      const rock = Matter.Bodies.circle(x, -r - 10, r, {
        label: 'rock',
        frictionAir: 0,
        restitution: 0,
        collisionFilter: { category: 0x0001, mask: 0x0002 },
      });
      Matter.Body.setVelocity(rock, {
        x: (Math.random() - 0.5) * 1.5,
        y: 3 + Math.random() * 3,
      });
      rockRadii.current.set(rock.id, r);
      Matter.Composite.add(engineRef.current.world, [rock]);
    }, SPAWN_MS);

    const gameLoop = setInterval(() => {
      if (!engineRef.current || !shipBodyRef.current || isGameOverRef.current) return;

      Matter.Body.setPosition(shipBodyRef.current, { x: shipX.value, y: SHIP_Y });
      Matter.Engine.update(engineRef.current, 16);

      const allBodies = Matter.Composite.allBodies(engineRef.current.world);
      const toRemove = allBodies.filter(b => b.label === 'rock' && b.position.y > height + 80);
      toRemove.forEach(b => {
        Matter.Composite.remove(engineRef.current!.world, b);
        rockRadii.current.delete(b.id);
      });

      const live: Rock[] = allBodies
        .filter(b => b.label === 'rock' && b.position.y <= height + 80)
        .map(b => ({
          id: b.id,
          x: b.position.x,
          y: b.position.y,
          r: rockRadii.current.get(b.id) ?? 15,
        }));

      setRocks(live);
    }, 16);

    const scoreTimer = setInterval(() => {
      if (!isGameOverRef.current) setScore(s => s + 1);
    }, 1000);

    return () => {
      clearInterval(gameLoop);
      clearInterval(spawnTimer);
      clearInterval(scoreTimer);
      Matter.Engine.clear(engine);
    };
  }, [gameKey, width, height, SHIP_Y, shipX]);

  const panGesture = Gesture.Pan()
    .minDistance(0)
    .onChange(e => {
      'worklet';
      shipX.value = Math.max(50, Math.min(width - 50, e.absoluteX));
    });

  const tapGesture = useMemo(
    () =>
      Gesture.Tap()
        .runOnJS(true)
        .enabled(gameOver)
        .onEnd(() => {
          setGameOver(false);
          setScore(0);
          setRocks([]);
          setGameKey(k => k + 1);
        }),
    [gameOver],
  );

  const gesture = Gesture.Simultaneous(panGesture, tapGesture);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <GestureDetector gesture={gesture}>
        <View style={{ flex: 1, backgroundColor: '#04040e' }}>
          <Canvas style={StyleSheet.absoluteFill}>
            {stars.map(s => (
              <Circle key={s.key} cx={s.x} cy={s.y} r={s.r} color="white" opacity={s.opacity} />
            ))}

            {rocks.map(rock => (
              <Circle key={rock.id} cx={rock.x} cy={rock.y} r={rock.r} color="#cc4400">
                <Shadow dx={0} dy={0} blur={9} color="#ff4400" />
              </Circle>
            ))}

            <Group transform={shipTransform}>
              <Circle cx={0} cy={26} r={9} color="#ff7700" opacity={0.8}>
                <Shadow dx={0} dy={0} blur={24} color="#ff6600" />
              </Circle>
              <Path path={shipPath} color="#99ccff">
                <Shadow dx={0} dy={0} blur={10} color="#0099ff" />
              </Path>
              <Circle cx={0} cy={-8} r={5} color="#00eeff">
                <Shadow dx={0} dy={0} blur={7} color="#00ffff" />
              </Circle>
            </Group>
          </Canvas>

          <Text style={styles.score}>{score}s</Text>

          {gameOver && (
            <View style={styles.overlay} pointerEvents="none">
              <Text style={styles.gameOverTitle}>GAME OVER</Text>
              <Text style={styles.survivedText}>Survived {score}s</Text>
              <Text style={styles.tapHint}>Tap to play again</Text>
            </View>
          )}
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  score: {
    position: 'absolute',
    top: 52,
    alignSelf: 'center',
    color: '#ffffff88',
    fontSize: 20,
    fontWeight: '600',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#04040ecc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gameOverTitle: {
    color: '#ff4444',
    fontSize: 52,
    fontWeight: 'bold',
    letterSpacing: 3,
  },
  survivedText: {
    color: '#ffffffcc',
    fontSize: 22,
    marginTop: 14,
  },
  tapHint: {
    color: '#ffffff55',
    fontSize: 17,
    marginTop: 28,
  },
});
