import time


class RequestTimingMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        path_url = request.path
        method_type = request.method
        start_time = time.perf_counter()
        response = self.get_response(request)
        end_time = time.perf_counter()
        passed_time = end_time-start_time
        print(f"URL: {path_url}. Method: {method_type}. Time has passed: {passed_time:.2f}")

        return response

