import 'dart:convert';
import 'package:http/http.dart' as http;
import '../utils/constants.dart';
import 'auth_service.dart';

class MarketplaceService {
  final AuthService _authService = AuthService();

  Future<Map<String, String>> _getHeaders({bool requireAuth = false}) async {
    final token = await _authService.getIdToken();
    return {
      'Content-Type': 'application/json',
      if (token != null) 'Authorization': 'Bearer $token',
    };
  }

  Future<List<Map<String, dynamic>>> getListings({String? category}) async {
    try {
      String url = '${AppConstants.baseUrl}/marketplace';
      if (category != null && category.isNotEmpty) {
        url += '?category=$category';
      }

      final response = await http.get(
        Uri.parse(url),
        headers: await _getHeaders(),
      );

      if (response.statusCode == 200) {
        final List<dynamic> data = jsonDecode(response.body);
        return data.cast<Map<String, dynamic>>();
      } else {
        throw Exception('Failed to load listings: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Error fetching listings: $e');
    }
  }

  Future<Map<String, dynamic>> getListingDetails(String id) async {
    try {
      final response = await http.get(
        Uri.parse('${AppConstants.baseUrl}/marketplace/$id'),
        headers: await _getHeaders(),
      );

      if (response.statusCode == 200) {
        return jsonDecode(response.body);
      } else {
        throw Exception('Failed to load listing: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Error fetching listing: $e');
    }
  }

  Future<Map<String, dynamic>> createListing({
    required String title,
    required String description,
    required double price,
    required String category,
    String? location,
    String? image,
    String? contactInfo,
  }) async {
    try {
      final response = await http.post(
        Uri.parse('${AppConstants.baseUrl}/marketplace'),
        headers: await _getHeaders(requireAuth: true),
        body: jsonEncode({
          'title': title,
          'description': description,
          'price': price,
          'category': category,
          if (location != null) 'location': location,
          if (image != null) 'image': image,
          if (contactInfo != null) 'contactInfo': contactInfo,
        }),
      );

      if (response.statusCode == 200 || response.statusCode == 201) {
        return jsonDecode(response.body);
      } else {
        throw Exception('Failed to create listing: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Error creating listing: $e');
    }
  }

  Future<List<Map<String, dynamic>>> getMyListings() async {
    try {
      final response = await http.get(
        Uri.parse('${AppConstants.baseUrl}/marketplace/user/me'),
        headers: await _getHeaders(requireAuth: true),
      );

      if (response.statusCode == 200) {
        final List<dynamic> data = jsonDecode(response.body);
        return data.cast<Map<String, dynamic>>();
      } else {
        throw Exception('Failed to load my listings: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Error fetching my listings: $e');
    }
  }

  Future<void> deleteListing(String id) async {
    try {
      final response = await http.delete(
        Uri.parse('${AppConstants.baseUrl}/marketplace/$id'),
        headers: await _getHeaders(requireAuth: true),
      );

      if (response.statusCode != 200) {
        throw Exception('Failed to delete listing: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Error deleting listing: $e');
    }
  }
}
