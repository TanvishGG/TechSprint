import 'package:firebase_auth/firebase_auth.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'dart:convert';
import 'package:http/http.dart' as http;
import '../utils/constants.dart';

class AuthService {
  final FirebaseAuth _auth = FirebaseAuth.instance;
  final GoogleSignIn _googleSignIn = GoogleSignIn();


  User? get currentUser => _auth.currentUser;


  Stream<User?> get authStateChanges => _auth.authStateChanges();


  Future<UserCredential?> signInWithGoogle() async {
    try {

      final GoogleSignInAccount? googleUser = await _googleSignIn.signIn();
      if (googleUser == null) return null;


      final GoogleSignInAuthentication googleAuth =
          await googleUser.authentication;


      final OAuthCredential credential = GoogleAuthProvider.credential(
        accessToken: googleAuth.accessToken,
        idToken: googleAuth.idToken,
      );


      final UserCredential userCredential = await _auth.signInWithCredential(
        credential,
      );


      await _syncUserWithBackend(userCredential.user);

      return userCredential;
    } catch (e) {
      print("Error signing in with Google: $e");
      return null;
    }
  }


  Future<void> signOut() async {
    await _googleSignIn.signOut();
    await _auth.signOut();
  }


  Future<String?> getIdToken() async {
    return await _auth.currentUser?.getIdToken();
  }


  Future<void> _syncUserWithBackend(User? user) async {
    if (user == null) return;

    try {
      final token = await user.getIdToken();

      final response = await http.post(
        Uri.parse('${AppConstants.baseUrl}${AppConstants.authEndpoint}/sync'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode({
          'email': user.email,
          'displayName': user.displayName,
          'photoURL': user.photoURL,
        }),
      );

      if (response.statusCode != 200) {
        print('Failed to sync user with backend: ${response.body}');
      }
    } catch (e) {
      print('Error syncing user with backend: $e');
    }
  }


  Future<bool> updateProfile({
    String? name,
    String? bio,
    List<String>? crops,
    String? farmSize,
    String? waterSource,
    String? location,
  }) async {
    try {
      final token = await getIdToken();
      if (token == null) return false;

      final response = await http.post(
        Uri.parse(
          '${AppConstants.baseUrl}${AppConstants.authEndpoint}/profile',
        ),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode({
          if (name != null) 'name': name,
          if (bio != null) 'bio': bio,
          'role': 'user',
          if (crops != null) 'crops': crops,
          if (farmSize != null) 'farmSize': farmSize,
          if (waterSource != null) 'waterSource': waterSource,
          if (location != null) 'location': location,
        }),
      );

      if (response.statusCode == 200) {
        print('Profile updated successfully');
        return true;
      } else {
        print('Failed to update profile: ${response.body}');
        return false;
      }
    } catch (e) {
      print('Error updating profile: $e');
      return false;
    }
  }


  Future<Map<String, dynamic>?> getProfile() async {
    try {
      final token = await getIdToken();
      if (token == null) return null;

      final response = await http.get(
        Uri.parse(
          '${AppConstants.baseUrl}${AppConstants.authEndpoint}/profile',
        ),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
      );

      if (response.statusCode == 200) {
        return jsonDecode(response.body);
      } else {
        print('Failed to get profile: ${response.body}');
        return null;
      }
    } catch (e) {
      print('Error getting profile: $e');
      return null;
    }
  }
}
