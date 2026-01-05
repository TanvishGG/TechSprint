import 'dart:convert';
import 'package:http/http.dart' as http;
import '../utils/constants.dart';
import 'auth_service.dart';

class HeatmapService {
  final AuthService _authService = AuthService();

  Future<List<dynamic>> getLogs(String type) async {
    try {
      final token = await _authService.getIdToken();
      final url = Uri.parse(
        '${AppConstants.baseUrl}/predictions/logs?type=$type',
      );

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
        throw Exception('Failed to load logs: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Error loading logs: $e');
    }
  }
}
