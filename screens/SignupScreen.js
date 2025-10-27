import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  Button, 
  StyleSheet, 
  Alert,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from '../constant';

const SignupScreen = ({ navigation }) => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    address: '',
    phoneNumber: '',
    birthDate: new Date(),
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [loading, setLoading] = useState(false);

  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [isOtpVerified, setIsOtpVerified] = useState(false);

  // Password strength state
  const [passwordStrength, setPasswordStrength] = useState({
    score: 0,
    label: 'Weak',
    color: '#ff4444',
    requirements: {
      length: false,
      uppercase: false,
      lowercase: false,
      number: false,
      symbol: false,
    }
  });

  const handleChange = (name, value) => {
    setFormData({ ...formData, [name]: value });
    
    // Check password strength when password changes
    if (name === 'password') {
      checkPasswordStrength(value);
    }
  };

  const checkPasswordStrength = (password) => {
    const requirements = {
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /[0-9]/.test(password),
      symbol: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password),
    };

    // Calculate score (0-5)
    const score = Object.values(requirements).filter(Boolean).length;
    
    let label, color;
    if (score <= 2) {
      label = 'Weak';
      color = '#ff4444';
    } else if (score <= 4) {
      label = 'Good';
      color = '#ffaa00';
    } else {
      label = 'Strong';
      color = '#00ff00';
    }

    setPasswordStrength({
      score,
      label,
      color,
      requirements,
    });
  };

  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setFormData({ ...formData, birthDate: selectedDate });
    }
  };

  // Send OTP
  const handleSendOTP = async () => {
    if (!formData.email.trim()) return Alert.alert('Error', 'Enter your email first');
    setLoading(true);
    try {
      const response = await fetch(`${BASE_URL}/send-otp/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email.trim() }),
      });

      const data = await response.json();
      if (response.ok) {
        Alert.alert('OTP Sent', `Check your email (${formData.email}) for the OTP.`);
        setOtpSent(true);
      } else {
        Alert.alert('Error', data.error || 'Failed to send OTP.');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  // Verify OTP
  const handleVerifyOTP = async () => {
    if (!otpCode.trim()) return Alert.alert('Error', 'Enter the OTP');
    setLoading(true);
    try {
      const response = await fetch(`${BASE_URL}/verify-otp/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email.trim(),
          otp: otpCode.trim(),
        }),
      });

      const data = await response.json();
      console.log('OTP verify response:', data);

      if (response.ok && data.message.toLowerCase().includes('otp verified')) {
        Alert.alert('Success', 'OTP verified successfully!');
        setIsOtpVerified(true);
      } else {
        Alert.alert('Error', data.error || 'Invalid OTP.');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const validateForm = () => {
    if (!formData.username.trim()) { Alert.alert('Validation Error', 'Username is required'); return false; }
    if (!formData.email.trim()) { Alert.alert('Validation Error', 'Email is required'); return false; }
    if (!formData.password) { Alert.alert('Validation Error', 'Password is required'); return false; }
    if (formData.password.length < 8) { 
      Alert.alert('Validation Error', 'Password must be at least 8 characters'); 
      return false; 
    }
    if (passwordStrength.score < 3) { 
      Alert.alert('Validation Error', 'Please use a stronger password'); 
      return false; 
    }
    if (!formData.firstName.trim()) { Alert.alert('Validation Error', 'First name is required'); return false; }
    if (!formData.lastName.trim()) { Alert.alert('Validation Error', 'Last name is required'); return false; }
    if (!isOtpVerified) { Alert.alert('Error', 'Please verify your OTP first'); return false; }
    return true;
  };

  const handleSignup = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const response = await fetch(`${BASE_URL}/api/signup/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: formData.username.trim(),
          email: formData.email.trim(),
          password: formData.password,
          first_name: formData.firstName.trim(),
          last_name: formData.lastName.trim(),
          address: formData.address.trim(),
          phone_number: formData.phoneNumber.trim(),
          birth_date: formData.birthDate.toISOString().split('T')[0],
        }),
      });

      const data = await response.json();
      console.log('Signup response:', data);

      if (response.ok) {
        await AsyncStorage.setItem('userData', JSON.stringify(data.user));
        Alert.alert('Success', 'Account created successfully!', [
          { text: 'OK', onPress: () => navigation.navigate('Login') },
        ]);
      } else {
        Alert.alert('Signup failed', data.message || 'Please try again');
      }
    } catch (error) {
      console.error('Signup error:', error);
      Alert.alert('Error', 'Failed to connect to server. Please check your internet connection.');
    } finally {
      setLoading(false);
    }
  };

  // Render password strength bar
  const renderPasswordStrengthBar = () => {
    const segments = 5;
    const activeSegments = passwordStrength.score;
    
    return (
      <View style={styles.strengthContainer}>
        <View style={styles.strengthBar}>
          {Array.from({ length: segments }).map((_, index) => (
            <View
              key={index}
              style={[
                styles.strengthSegment,
                {
                  backgroundColor: index < activeSegments ? passwordStrength.color : '#e0e0e0',
                  marginRight: index < segments - 1 ? 4 : 0,
                }
              ]}
            />
          ))}
        </View>
        <Text style={[styles.strengthText, { color: passwordStrength.color }]}>
          {passwordStrength.label}
        </Text>
      </View>
    );
  };

  // Render password requirements
  const renderPasswordRequirements = () => {
    const requirements = [
      { key: 'length', text: 'At least 8 characters', met: passwordStrength.requirements.length },
      { key: 'uppercase', text: 'One uppercase letter', met: passwordStrength.requirements.uppercase },
      { key: 'lowercase', text: 'One lowercase letter', met: passwordStrength.requirements.lowercase },
      { key: 'number', text: 'One number', met: passwordStrength.requirements.number },
      { key: 'symbol', text: 'One special character', met: passwordStrength.requirements.symbol },
    ];

    return (
      <View style={styles.requirementsContainer}>
        {requirements.map((req) => (
          <View key={req.key} style={styles.requirementItem}>
            <MaterialIcons
              name={req.met ? "check-circle" : "radio-button-unchecked"}
              size={16}
              color={req.met ? '#00ff00' : '#666'}
            />
            <Text style={[styles.requirementText, { color: req.met ? '#00ff00' : '#666' }]}>
              {req.text}
            </Text>
          </View>
        ))}
      </View>
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Create Account</Text>

      <TextInput 
        placeholder="Username" 
        value={formData.username} 
        onChangeText={(text) => handleChange('username', text)} 
        style={styles.input} 
        autoCapitalize="none" 
      />
      
      <TextInput 
        placeholder="Email" 
        value={formData.email} 
        onChangeText={(text) => handleChange('email', text)} 
        style={styles.input} 
        autoCapitalize="none" 
        keyboardType="email-address" 
      />

      {!otpSent ? (
        <TouchableOpacity style={styles.sendOtpButton} onPress={handleSendOTP}>
          <Text style={styles.buttonText}>Send OTP</Text>
        </TouchableOpacity>
      ) : (
        <>
          <TextInput 
            placeholder="Enter OTP" 
            value={otpCode} 
            onChangeText={setOtpCode} 
            keyboardType="numeric" 
            style={styles.input} 
          />
          <TouchableOpacity style={styles.verifyOtpButton} onPress={handleVerifyOTP}>
            <Text style={styles.buttonText}>Verify OTP</Text>
          </TouchableOpacity>
        </>
      )}

      <TextInput 
        placeholder="Password" 
        value={formData.password} 
        onChangeText={(text) => handleChange('password', text)} 
        style={styles.input} 
        secureTextEntry 
      />
      
      {/* Password Strength Indicator */}
      {formData.password.length > 0 && (
        <View style={styles.passwordStrengthContainer}>
          {renderPasswordStrengthBar()}
          {renderPasswordRequirements()}
        </View>
      )}

      <TextInput 
        placeholder="First Name" 
        value={formData.firstName} 
        onChangeText={(text) => handleChange('firstName', text)} 
        style={styles.input} 
      />
      <TextInput 
        placeholder="Last Name" 
        value={formData.lastName} 
        onChangeText={(text) => handleChange('lastName', text)} 
        style={styles.input} 
      />
      <TextInput 
        placeholder="Address" 
        value={formData.address} 
        onChangeText={(text) => handleChange('address', text)} 
        style={styles.input} 
      />
      <TextInput 
        placeholder="Phone Number" 
        value={formData.phoneNumber} 
        onChangeText={(text) => handleChange('phoneNumber', text)} 
        style={styles.input} 
        keyboardType="phone-pad" 
      />

      <TouchableOpacity style={styles.dateInput} onPress={() => setShowDatePicker(true)}>
        <Text style={styles.dateText}>{formData.birthDate.toLocaleDateString()}</Text>
        <MaterialIcons name="calendar-today" size={20} color="#91e5aa" />
      </TouchableOpacity>

      {showDatePicker && (
        <DateTimePicker 
          value={formData.birthDate} 
          mode="date" 
          display="default" 
          onChange={handleDateChange} 
          maximumDate={new Date()} 
        />
      )}

      {loading ? (
        <ActivityIndicator size="large" color="#91e5aa" style={styles.loader} />
      ) : (
        <TouchableOpacity
          style={[styles.signupButton, (!isOtpVerified || passwordStrength.score < 3) && { backgroundColor: '#ccc' }]}
          onPress={handleSignup}
          disabled={!isOtpVerified || passwordStrength.score < 3}
        >
          <Text style={styles.signupButtonText}>
            {isOtpVerified ? 'Sign Up' : 'Verify OTP to Continue'}
          </Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity style={styles.loginLink} onPress={() => navigation.navigate('Login')}>
        <Text style={styles.loginText}>
          Already have an account? <Text style={styles.loginLinkText}>Login</Text>
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 25, backgroundColor: '#f8f4ff' },
  title: { marginTop: 50, fontSize: 28, fontWeight: 'bold', color: '#91e5aa', marginBottom: 30, textAlign: 'center' },
  input: { height: 50, borderWidth: 1, borderColor: '#ddd', borderRadius: 8, paddingHorizontal: 15, marginBottom: 15, backgroundColor: '#fff' },
  dateInput: { height: 50, borderWidth: 1, borderColor: '#ddd', borderRadius: 8, paddingHorizontal: 15, marginBottom: 20, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dateText: { fontSize: 16, color: '#333' },
  sendOtpButton: { backgroundColor: '#28a745', height: 50, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginBottom: 15 },
  verifyOtpButton: { backgroundColor: '#007bff', height: 50, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginBottom: 15 },
  signupButton: { backgroundColor: '#91e5aa', height: 50, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginBottom: 15 },
  signupButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  loginLink: { marginTop: 10, alignItems: 'center' },
  loginText: { color: '#666' },
  loginLinkText: { color: '#91e5aa', fontWeight: 'bold' },
  loader: { marginVertical: 20 },
  
  // Password strength styles
  passwordStrengthContainer: {
    marginBottom: 20,
    padding: 15,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  strengthContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  strengthBar: {
    flexDirection: 'row',
    flex: 1,
    marginRight: 10,
  },
  strengthSegment: {
    flex: 1,
    height: 6,
    borderRadius: 3,
  },
  strengthText: {
    fontSize: 14,
    fontWeight: 'bold',
    minWidth: 50,
    textAlign: 'right',
  },
  requirementsContainer: {
    marginTop: 5,
  },
  requirementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  requirementText: {
    fontSize: 12,
    marginLeft: 8,
  },
});

export default SignupScreen;