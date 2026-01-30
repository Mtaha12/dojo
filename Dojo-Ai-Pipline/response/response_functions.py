
def success(message="Success", data=None):
    return {
        "status": "success",
        "message": message,
        "data": data
    }

def failed(message="Bad Request"):
    return {
        "status": "failed",
        "message": message
    }

def not_found(message="Not Found"):
    return {
        "status": "failed",
        "message": message
    }

import json

def global_exception_error(message="Internal Server Error"):
    return{
        "status": "error",
        "message": message,
    }


def internal_server_error(message="Internal Server Error"):
    return {
        "status": "failed",
        "message": message
    }

def unauthorized(message="Unauthorized"):
    return {
        "status": "failed",
        "message": message
    }

def forbidden(message="Forbidden"):
    return {
        "status": "failed",
        "message": message
    }