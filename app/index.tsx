import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";

const { width, height } = Dimensions.get('window');

interface PetData {
  dailyPets: number;
  currentStreak: number;
  lastPetDate: string;
}

export default function Index() {
  const [petData, setPetData] = useState<PetData>({
    dailyPets: 0,
    currentStreak: 0,
    lastPetDate: new Date().toDateString()
  });
  
  const [rockScale] = useState(new Animated.Value(1));
  const [rockRotation] = useState(new Animated.Value(0));
  const [isHappy, setIsHappy] = useState(false);

  const PET_GOAL = 100;

  useEffect(() => {
    loadPetData();
  }, []);

  useEffect(() => {
    checkDailyReset();
    updateRockMood();
  }, [petData.dailyPets, petData.lastPetDate]);

  const loadPetData = async () => {
    try {
      const savedData = await AsyncStorage.getItem('petRockData');
      if (savedData) {
        setPetData(JSON.parse(savedData));
      }
    } catch (error) {
      console.error('Error loading pet data:', error);
    }
  };

  const savePetData = async (newData: PetData) => {
    try {
      await AsyncStorage.setItem('petRockData', JSON.stringify(newData));
    } catch (error) {
      console.error('Error saving pet data:', error);
    }
  };

  const checkDailyReset = () => {
    const today = new Date().toDateString();
    if (petData.lastPetDate !== today) {
      const newStreak = petData.dailyPets >= PET_GOAL ? petData.currentStreak + 1 : 0;
      setPetData(prev => ({
        ...prev,
        dailyPets: 0,
        currentStreak: newStreak,
        lastPetDate: today
      }));
    }
  };

  const updateRockMood = () => {
    setIsHappy(petData.dailyPets >= PET_GOAL);
  };

  const handlePetRock = async () => {
    // Haptic feedback
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    // Animate rock
    Animated.sequence([
      Animated.parallel([
        Animated.timing(rockScale, {
          toValue: 1.1,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(rockRotation, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(rockScale, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(rockRotation, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    const newPetData = {
      ...petData,
      dailyPets: petData.dailyPets + 1
    };
    
    setPetData(newPetData);
    await savePetData(newPetData);

    // Show celebration when reaching goal
    if (newPetData.dailyPets === PET_GOAL) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("🎉 Rock is Happy!", "You've petted your rock 100 times today!");
    }
  };

  const getRockEmoji = () => {
    if (isHappy) return "🪨✨";
    if (petData.dailyPets >= PET_GOAL * 0.5) return "🪨😊";
    if (petData.dailyPets >= PET_GOAL * 0.25) return "🪨🙂";
    return "🪨😢";
  };

  const getProgressColor = () => {
    const progress = petData.dailyPets / PET_GOAL;
    if (progress >= 1) return "#4CAF50"; // Green
    if (progress >= 0.5) return "#FF9800"; // Orange
    return "#F44336"; // Red
  };

  const spin = rockRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '10deg']
  });

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Pet Pet Rock</Text>
        <Text style={styles.subtitle}>Keep your rock happy! 🪨</Text>
      </View>

      {/* Rock Display */}
      <View style={styles.rockContainer}>
        <TouchableOpacity 
          onPress={handlePetRock}
          style={styles.rockButton}
          activeOpacity={0.8}
        >
          <Animated.View 
            style={[
              styles.rock,
              {
                transform: [
                  { scale: rockScale },
                  { rotate: spin }
                ]
              }
            ]}
          >
            <Text style={styles.rockEmoji}>{getRockEmoji()}</Text>
          </Animated.View>
        </TouchableOpacity>
        
        <Text style={styles.rockMood}>
          {isHappy ? "Rock is HAPPY! ✨" : "Rock needs more pets 😢"}
        </Text>
      </View>

      {/* Stats Container */}
      <View style={styles.statsContainer}>
        {/* Pet Counter */}
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{petData.dailyPets}</Text>
          <Text style={styles.statLabel}>Pets Today</Text>
          <View style={styles.progressBar}>
            <View 
              style={[
                styles.progressFill, 
                { 
                  width: `${Math.min((petData.dailyPets / PET_GOAL) * 100, 100)}%`,
                  backgroundColor: getProgressColor()
                }
              ]} 
            />
          </View>
          <Text style={styles.goalText}>Goal: {PET_GOAL} pets</Text>
        </View>

        {/* Streak Counter */}
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{petData.currentStreak}</Text>
          <Text style={styles.statLabel}>Day Streak</Text>
          <Text style={styles.streakEmoji}>🔥</Text>
        </View>
      </View>

      {/* Instructions */}
      <View style={styles.instructions}>
        <Text style={styles.instructionText}>
          Tap the rock to pet it! Pet 100 times daily to keep it happy and maintain your streak.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2C3E50',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#7F8C8D',
  },
  rockContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  rockButton: {
    marginBottom: 20,
  },
  rock: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#E8E8E8',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  rockEmoji: {
    fontSize: 30,
  },
  rockMood: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2C3E50',
    textAlign: 'center',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 40,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 8,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statNumber: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#2C3E50',
    marginBottom: 8,
  },
  statLabel: {
    fontSize: 14,
    color: '#7F8C8D',
    marginBottom: 12,
    textAlign: 'center',
  },
  progressBar: {
    width: '100%',
    height: 8,
    backgroundColor: '#E8E8E8',
    borderRadius: 4,
    marginBottom: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  goalText: {
    fontSize: 12,
    color: '#7F8C8D',
  },
  streakEmoji: {
    fontSize: 24,
  },
  instructions: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  instructionText: {
    fontSize: 14,
    color: '#7F8C8D',
    textAlign: 'center',
    lineHeight: 20,
  },
});
