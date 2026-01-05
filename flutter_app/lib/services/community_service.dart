import 'dart:convert';
import 'package:http/http.dart' as http;
import '../utils/constants.dart';
import 'auth_service.dart';

class CommunityService {
  final AuthService _authService = AuthService();

  Future<List<dynamic>> getPosts() async {
    try {
      final token = await _authService.getIdToken();
      final url = Uri.parse('${AppConstants.baseUrl}/community/posts');

      final response = await http.get(
        url,
        headers: {
          'Content-Type': 'application/json',
          if (token != null) 'Authorization': 'Bearer $token',
        },
      );

      if (response.statusCode == 200) {
        return jsonDecode(response.body);
      } else {
        throw Exception('Failed to load posts: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Error loading posts: $e');
    }
  }

  Future<void> createPost({
    required String title,
    required String content,
    List<String>? tags,
  }) async {
    try {
      final token = await _authService.getIdToken();
      if (token == null) throw Exception('User not authenticated');

      final url = Uri.parse('${AppConstants.baseUrl}/community/posts');

      final response = await http.post(
        url,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode({
          'title': title,
          'content': content,
          'tags': tags ?? [],
        }),
      );

      if (response.statusCode != 200 && response.statusCode != 201) {
        throw Exception('Failed to create post: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Error creating post: $e');
    }
  }
}
