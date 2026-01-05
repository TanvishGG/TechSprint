import 'dart:convert';
import 'package:http/http.dart' as http;
import '../utils/constants.dart';
import 'auth_service.dart';

class ChatService {
  final AuthService _authService = AuthService();

  Future<Map<String, dynamic>> sendMessage({
    required String message,
    required String lang,
    required String sessionId,
    List<Map<String, String>>? history,
    String? crop,
    String? diseaseName,
    double? diseaseConfidence,
  }) async {
    try {
      final token = await _authService.getIdToken();
      final url = Uri.parse(
        '${AppConstants.baseUrl}${AppConstants.chatEndpoint}/converse',
      );

      final body = {
        'session_id': sessionId,
        'farmer_text': message,
        'lang': lang,
        if (crop != null) 'crop': crop,
        if (diseaseName != null) 'disease_name': diseaseName,
        if (diseaseConfidence != null) 'disease_confidence': diseaseConfidence,
        if (history != null) 'history': history,
      };

      final response = await http.post(
        url,
        headers: {
          'Content-Type': 'application/json',
          if (token != null) 'Authorization': 'Bearer $token',
        },
        body: jsonEncode(body),
      );

      if (response.statusCode == 200) {
        return jsonDecode(response.body);
      } else {
        throw Exception('Failed to send message: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Error sending message: $e');
    }
  }
}
